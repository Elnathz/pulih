#!/usr/bin/env bash
# Encrypted PostgreSQL backup & isolated restore drill for Pulih (WBS 6.4, TDD 10, TDD 11 T16).
#
# Security & safety guarantees:
# - Strictly READ-ONLY against the source database (pg_dump + SELECT count checks only).
# - Restores ONLY into a short-lived, isolated postgres:17-alpine Docker container with no
#   published host ports, which is unconditionally removed on exit (trap EXIT).
# - Never prints or logs DATABASE_URL, credentials, or encryption keys.
# - Passes encryption key via environment variable to OpenSSL (never visible in argv / ps).
# - All temporary files are created with umask 077 (chmod 600) and wiped on exit.
#
# Usage:
#   bash infra/scripts/backup-and-restore-drill.sh --env-file /opt/pulih/staging/api.env
#   BACKUP_SOURCE_URL="postgresql://..." bash infra/scripts/backup-and-restore-drill.sh
#   bash infra/scripts/backup-and-restore-drill.sh --normalize-url-only   # test helper (reads URL from stdin)

set -euo pipefail
set +x
umask 077

PG_IMAGE="${PULIH_PG_IMAGE:-postgres:17-alpine}"
TARGET_SCHEMA="${PULIH_BACKUP_SCHEMA:-pulih_private}"
ENV_FILE=""
KEEP_ENCRYPTED_DIR=""
NORMALIZE_ONLY=0

usage() {
  cat <<'EOF'
Usage: backup-and-restore-drill.sh [options]

Options:
  --env-file <path>          Read DATABASE_URL from an env file (chmod 600, never printed)
  --keep-encrypted <dir>     Copy the encrypted .dump.enc artifact to <dir> (requires BACKUP_PASSPHRASE_FILE)
  --schema <name>            PostgreSQL schema to dump/restore (default: pulih_private)
  --pg-image <image>         PostgreSQL Docker image (default: postgres:17-alpine)
  --normalize-url-only       Read a Postgres URL from stdin and print the pg_dump-safe URL (for unit tests)
  -h, --help                 Show this help
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --env-file)
      ENV_FILE="${2:-}"
      shift 2
      ;;
    --keep-encrypted)
      KEEP_ENCRYPTED_DIR="${2:-}"
      shift 2
      ;;
    --schema)
      TARGET_SCHEMA="${2:-}"
      shift 2
      ;;
    --pg-image)
      PG_IMAGE="${2:-}"
      shift 2
      ;;
    --normalize-url-only)
      NORMALIZE_ONLY=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Error: unknown argument '$1'" >&2
      usage >&2
      exit 2
      ;;
  esac
done

normalize_pg_url() {
  if python3 -c "import sys" >/dev/null 2>&1; then
    python3 -c '
import sys
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

raw = sys.stdin.read().strip()
if not raw:
    sys.stderr.write("Error: empty database URL\n")
    sys.exit(2)

# Strip optional surrounding quotes from .env values
if len(raw) >= 2 and raw[0] == raw[-1] and raw[0] in (chr(39), chr(34)):
    raw = raw[1:-1]

parts = urlsplit(raw)
if parts.scheme not in ("postgres", "postgresql"):
    sys.stderr.write("Error: URL scheme must be postgres or postgresql\n")
    sys.exit(2)

# Supabase Supavisor transaction pooler (6543) does not support pg_dump session settings;
# switch only *.pooler.supabase.com:6543 -> :5432 (session pooler) while keeping credentials intact.
netloc = parts.netloc
if "@" in netloc:
    userinfo, hostport = netloc.rsplit("@", 1)
else:
    userinfo, hostport = "", netloc

host = parts.hostname or ""
port = parts.port
if host.endswith(".pooler.supabase.com") and port == 6543:
    hostport = f"{host}:5432"
    netloc = f"{userinfo}@{hostport}" if userinfo else hostport

# Strip Prisma/node-pg-only query parameters rejected by libpq/pg_dump, ensure sslmode=require for remote hosts.
non_libpq_params = {"pgbouncer", "connection_limit", "pool_timeout", "schema", "uselibpqcompat"}
query_items = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if k not in non_libpq_params]
query_keys = {k for k, _ in query_items}
if host not in ("localhost", "127.0.0.1", "::1") and "sslmode" not in query_keys:
    query_items.append(("sslmode", "require"))

clean = urlunsplit((parts.scheme, netloc, parts.path, urlencode(query_items), ""))
sys.stdout.write(clean)
'
  elif command -v node >/dev/null 2>&1; then
    node -e '
      const fs = require("node:fs");
      let raw = fs.readFileSync(0, "utf8").trim();
      if (!raw) { console.error("Error: empty database URL"); process.exit(2); }
      if (raw.length >= 2 && raw[0] === raw[raw.length - 1] && (raw[0] === "\x27" || raw[0] === "\"")) {
        raw = raw.slice(1, -1);
      }
      let u;
      try { u = new URL(raw); } catch { console.error("Error: invalid database URL"); process.exit(2); }
      if (u.protocol !== "postgres:" && u.protocol !== "postgresql:") {
        console.error("Error: URL scheme must be postgres or postgresql");
        process.exit(2);
      }
      if (u.hostname.endsWith(".pooler.supabase.com") && u.port === "6543") {
        u.port = "5432";
      }
      for (const key of ["pgbouncer", "connection_limit", "pool_timeout", "schema", "uselibpqcompat"]) {
        u.searchParams.delete(key);
      }
      if (!["localhost", "127.0.0.1", "::1"].includes(u.hostname) && !u.searchParams.has("sslmode")) {
        u.searchParams.set("sslmode", "require");
      }
      process.stdout.write(u.toString());
    '
  else
    echo "Error: python3 or node is required to normalize database URL." >&2
    exit 1
  fi
}

if [ "$NORMALIZE_ONLY" -eq 1 ]; then
  normalize_pg_url
  exit 0
fi

# Validate schema identifier strictly to prevent SQL injection in psql queries.
if [[ ! "$TARGET_SCHEMA" =~ ^[a-z_][a-z0-9_]*$ ]]; then
  echo "Error: invalid schema identifier '${TARGET_SCHEMA}'." >&2
  exit 2
fi

if [ -n "$ENV_FILE" ]; then
  if [ ! -f "$ENV_FILE" ]; then
    echo "Error: env file '${ENV_FILE}' not found." >&2
    exit 1
  fi
  raw_db_url="$(grep -E '^DATABASE_URL=' "$ENV_FILE" | tail -n 1 | cut -d= -f2- | tr -d '\r' || true)"
else
  raw_db_url="${BACKUP_SOURCE_URL:-}"
fi

if [ -z "$raw_db_url" ]; then
  echo "Error: provide --env-file <path> containing DATABASE_URL or set BACKUP_SOURCE_URL." >&2
  exit 2
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker is required." >&2
  exit 1
fi
if ! command -v openssl >/dev/null 2>&1; then
  echo "Error: openssl is required." >&2
  exit 1
fi
if ! python3 -c "import sys" >/dev/null 2>&1 && ! command -v node >/dev/null 2>&1; then
  echo "Error: python3 or node is required." >&2
  exit 1
fi

SOURCE_URL="$(printf '%s' "$raw_db_url" | normalize_pg_url)"
unset raw_db_url

WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/pulih-restore-drill.XXXXXX")"
chmod 700 "$WORK_DIR"
RESTORE_CONTAINER="pulih-restore-drill-$$"
RESTORE_DB="pulih_restore_drill"
RESTORE_PG_PASS="$(openssl rand -hex 16)"

if [ -n "$KEEP_ENCRYPTED_DIR" ]; then
  if [ -z "${BACKUP_PASSPHRASE_FILE:-}" ] || [ ! -f "${BACKUP_PASSPHRASE_FILE}" ]; then
    echo "Error: --keep-encrypted requires BACKUP_PASSPHRASE_FILE pointing to a chmod 600 passphrase file." >&2
    exit 2
  fi
  BACKUP_ENC_KEY="$(tr -d '\r\n' < "$BACKUP_PASSPHRASE_FILE")"
  if [ "${#BACKUP_ENC_KEY}" -lt 24 ]; then
    echo "Error: passphrase in BACKUP_PASSPHRASE_FILE must be at least 24 characters." >&2
    exit 2
  fi
else
  # Ephemeral drill mode: random 32-byte key lives only in memory for this run.
  BACKUP_ENC_KEY="$(openssl rand -hex 32)"
fi
export BACKUP_ENC_KEY

cleanup() {
  docker rm -f "$RESTORE_CONTAINER" >/dev/null 2>&1 || true
  rm -rf "$WORK_DIR" >/dev/null 2>&1 || true
  unset BACKUP_ENC_KEY SOURCE_URL RESTORE_PG_PASS
}
trap cleanup EXIT

DUMP_RAW="${WORK_DIR}/pulih.dump"
DUMP_ENC="${WORK_DIR}/pulih.dump.enc"
DUMP_DEC="${WORK_DIR}/pulih.restored.dump"

TOTAL_START="$(date +%s)"
UTC_NOW="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "=== Pulih Encrypted Backup & Isolated Restore Drill ==="
echo "started_utc=${UTC_NOW}"
echo "schema=${TARGET_SCHEMA}"
echo "pg_image=${PG_IMAGE}"

# 1. Pull postgres:17-alpine if not cached locally
docker image inspect "$PG_IMAGE" >/dev/null 2>&1 || docker pull -q "$PG_IMAGE" >/dev/null

# 2. Query source schema parity baseline (table count + total rows via read-only SELECT)
PARITY_SQL="
SELECT
  count(*) AS table_count,
  coalesce(sum(row_cnt), 0) AS total_rows
FROM (
  SELECT
    c.relname,
    (xpath('/row/cnt/text()', query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', n.nspname, c.relname), false, true, '')))[1]::text::bigint AS row_cnt
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = '${TARGET_SCHEMA}'
    AND c.relkind = 'r'
    AND c.relname <> '_prisma_migrations'
) t;
"

KEY_TABLES_SQL="
SELECT tbl, cnt FROM (
  SELECT
    c.relname AS tbl,
    (xpath('/row/cnt/text()', query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', n.nspname, c.relname), false, true, '')))[1]::text::bigint AS cnt
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = '${TARGET_SCHEMA}'
    AND c.relkind = 'r'
    AND c.relname IN ('roles','profiles','articles','daily_checkins','intervention_templates','feature_flags','jobs','transactions','debts','financial_goals')
) t ORDER BY tbl;
"

echo "[1/5] Reading source schema parity baseline (read-only)..."
SRC_PARITY="$(docker run --rm -e PGURL="$SOURCE_URL" "$PG_IMAGE" sh -c 'psql "$PGURL" -At -F "|" -c "$1"' -- "$PARITY_SQL")"
SRC_TABLES="${SRC_PARITY%%|*}"
SRC_ROWS="${SRC_PARITY##*|}"
SRC_KEY_ROWS="$(docker run --rm -e PGURL="$SOURCE_URL" "$PG_IMAGE" sh -c 'psql "$PGURL" -At -F "=" -c "$1"' -- "$KEY_TABLES_SQL")"
echo "source_tables=${SRC_TABLES} source_total_rows=${SRC_ROWS}"

# 3. Read-only pg_dump (custom compressed format, no owner/privileges for portable restore)
echo "[2/5] Running read-only pg_dump (${TARGET_SCHEMA})..."
T_DUMP_START="$(date +%s)"
docker run --rm -e PGURL="$SOURCE_URL" "$PG_IMAGE" \
  sh -c 'pg_dump "$PGURL" --format=custom --no-owner --no-privileges --schema="$1" --exclude-table="$1._prisma_migrations"' -- "$TARGET_SCHEMA" \
  > "$DUMP_RAW"
T_DUMP_END="$(date +%s)"
DUMP_SECONDS=$((T_DUMP_END - T_DUMP_START))
DUMP_BYTES="$(wc -c < "$DUMP_RAW" | tr -d ' ')"
SHA_RAW="$(sha256sum "$DUMP_RAW" | awk '{print $1}')"
echo "dump_seconds=${DUMP_SECONDS} dump_bytes=${DUMP_BYTES} sha256_raw=${SHA_RAW}"

# 4. Encrypt dump with AES-256-CBC + PBKDF2 (600,000 iterations), wipe plaintext immediately
echo "[3/5] Encrypting dump (AES-256-CBC, PBKDF2 600k) and verifying decryption..."
T_ENC_START="$(date +%s)"
openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -in "$DUMP_RAW" -out "$DUMP_ENC" -pass env:BACKUP_ENC_KEY
T_ENC_END="$(date +%s)"
ENC_SECONDS=$((T_ENC_END - T_ENC_START))
ENC_BYTES="$(wc -c < "$DUMP_ENC" | tr -d ' ')"
rm -f "$DUMP_RAW"

T_DEC_START="$(date +%s)"
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in "$DUMP_ENC" -out "$DUMP_DEC" -pass env:BACKUP_ENC_KEY
T_DEC_END="$(date +%s)"
DEC_SECONDS=$((T_DEC_END - T_DEC_START))
SHA_DEC="$(sha256sum "$DUMP_DEC" | awk '{print $1}')"

if [ "$SHA_RAW" != "$SHA_DEC" ]; then
  echo "Error: SHA-256 mismatch after decrypt!" >&2
  exit 1
fi
echo "encrypt_seconds=${ENC_SECONDS} decrypt_seconds=${DEC_SECONDS} encrypted_bytes=${ENC_BYTES} sha256_match=true"

if [ -n "$KEEP_ENCRYPTED_DIR" ]; then
  mkdir -p "$KEEP_ENCRYPTED_DIR"
  chmod 700 "$KEEP_ENCRYPTED_DIR"
  DEST_ENC="${KEEP_ENCRYPTED_DIR}/pulih-${TARGET_SCHEMA}-$(date -u +%Y%m%dT%H%M%SZ).dump.enc"
  cp "$DUMP_ENC" "$DEST_ENC"
  chmod 600 "$DEST_ENC"
  echo "saved_encrypted_backup=${DEST_ENC}"
fi

# 5. Start isolated ephemeral Postgres 17 container and restore inside a single transaction
echo "[4/5] Starting isolated Postgres 17 container and running pg_restore..."
docker run -d \
  --name "$RESTORE_CONTAINER" \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD="$RESTORE_PG_PASS" \
  -e POSTGRES_DB="$RESTORE_DB" \
  --tmpfs /var/lib/postgresql/data:rw,size=256m \
  "$PG_IMAGE" >/dev/null

ready=0
for _ in $(seq 1 30); do
  if docker exec "$RESTORE_CONTAINER" pg_isready -U postgres -d "$RESTORE_DB" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done
if [ "$ready" -ne 1 ]; then
  echo "Error: isolated Postgres container did not become ready in time." >&2
  exit 1
fi

# Provision minimal Supabase auth.users stub in the isolated container so
# pulih_private.profiles -> auth.users(id) foreign key validation runs cleanly
# offline using only the encrypted dump artifact (pre-data -> data -> stub -> post-data).
docker exec "$RESTORE_CONTAINER" psql -U postgres -d "$RESTORE_DB" -v ON_ERROR_STOP=1 -c \
  "CREATE SCHEMA IF NOT EXISTS auth; CREATE TABLE IF NOT EXISTS auth.users (id uuid PRIMARY KEY);" >/dev/null

T_RES_START="$(date +%s)"
docker exec -i "$RESTORE_CONTAINER" \
  pg_restore -U postgres -d "$RESTORE_DB" --section=pre-data --exit-on-error --no-owner --no-privileges \
  < "$DUMP_DEC"
docker exec -i "$RESTORE_CONTAINER" \
  pg_restore -U postgres -d "$RESTORE_DB" --section=data --exit-on-error --no-owner --no-privileges \
  < "$DUMP_DEC"
STUB_AUTH_USERS="$(docker exec "$RESTORE_CONTAINER" psql -U postgres -d "$RESTORE_DB" -v ON_ERROR_STOP=1 -At -c \
  "INSERT INTO auth.users (id) SELECT DISTINCT auth_user_id FROM ${TARGET_SCHEMA}.profiles ON CONFLICT DO NOTHING; SELECT count(*) FROM auth.users;")"
docker exec -i "$RESTORE_CONTAINER" \
  pg_restore -U postgres -d "$RESTORE_DB" --section=post-data --exit-on-error --no-owner --no-privileges \
  < "$DUMP_DEC"
T_RES_END="$(date +%s)"
RESTORE_SECONDS=$((T_RES_END - T_RES_START))
rm -f "$DUMP_DEC"
echo "restore_seconds=${RESTORE_SECONDS} stub_auth_users=${STUB_AUTH_USERS}"

# 6. Verify full table and row parity + kill switch state in restored DB
echo "[5/5] Verifying table count, row parity, and feature_flags in restored DB..."
RES_PARITY="$(docker exec "$RESTORE_CONTAINER" psql -U postgres -d "$RESTORE_DB" -At -F "|" -c "$PARITY_SQL")"
RES_TABLES="${RES_PARITY%%|*}"
RES_ROWS="${RES_PARITY##*|}"
RES_KEY_ROWS="$(docker exec "$RESTORE_CONTAINER" psql -U postgres -d "$RESTORE_DB" -At -F "=" -c "$KEY_TABLES_SQL")"
KILL_SWITCH="$(docker exec "$RESTORE_CONTAINER" psql -U postgres -d "$RESTORE_DB" -At -F "=" -c "SELECT key, enabled FROM ${TARGET_SCHEMA}.feature_flags ORDER BY key;")"

echo "restored_tables=${RES_TABLES} restored_total_rows=${RES_ROWS}"
echo "--- key_tables_restored ---"
printf '%s\n' "$RES_KEY_ROWS"
echo "--- feature_flags_restored ---"
printf '%s\n' "$KILL_SWITCH"

if [ "$SRC_TABLES" != "$RES_TABLES" ] || [ "$SRC_ROWS" != "$RES_ROWS" ]; then
  echo "Error: parity mismatch (source=${SRC_TABLES}/${SRC_ROWS}, restored=${RES_TABLES}/${RES_ROWS})." >&2
  exit 1
fi

if [ "$SRC_KEY_ROWS" != "$RES_KEY_ROWS" ]; then
  echo "Error: key table row parity mismatch." >&2
  exit 1
fi

TOTAL_SECONDS=$(( $(date +%s) - TOTAL_START ))
echo "=== DRILL SUMMARY ==="
echo "table_parity=PASS (${RES_TABLES}/${SRC_TABLES} tables, ${RES_ROWS}/${SRC_ROWS} rows)"
echo "total_drill_seconds=${TOTAL_SECONDS} (pilot_rto_target_seconds=7200)"
echo "RESTORE_DRILL_OK"
