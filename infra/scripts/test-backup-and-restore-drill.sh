#!/usr/bin/env bash
# Unit tests for infra/scripts/backup-and-restore-drill.sh helper logic (WBS 6.4).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DRILL_SCRIPT="${SCRIPT_DIR}/backup-and-restore-drill.sh"

PASS=0
FAIL=0

assert_eq() {
  local label="$1" expected="$2" actual="$3"
  if [ "$expected" = "$actual" ]; then
    echo "PASS: ${label}"
    PASS=$((PASS + 1))
  else
    echo "FAIL: ${label} (expected='${expected}', actual='${actual}')" >&2
    FAIL=$((FAIL + 1))
  fi
}

# 1. Supabase transaction pooler 6543 -> session pooler 5432, strip pgbouncer & connection_limit, enforce sslmode=require
in1='postgresql://pulih_runtime.projref:secretpass@aws-0-ap-southeast-2.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=10'
exp1='postgresql://pulih_runtime.projref:secretpass@aws-0-ap-southeast-2.pooler.supabase.com:5432/postgres?sslmode=require'
out1="$(printf '%s' "$in1" | bash "$DRILL_SCRIPT" --normalize-url-only)"
assert_eq "supabase pooler 6543 switches to 5432 and strips prisma params" "$exp1" "$out1"

# 1b. Strip node-pg uselibpqcompat=true parameter used by pulih-production aws-1 Singapore pooler
in1b='postgresql://pulih_runtime.projref:secretpass@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true&uselibpqcompat=true&sslmode=require'
exp1b='postgresql://pulih_runtime.projref:secretpass@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require'
out1b="$(printf '%s' "$in1b" | bash "$DRILL_SCRIPT" --normalize-url-only)"
assert_eq "supabase aws-1 pooler strips uselibpqcompat and pgbouncer" "$exp1b" "$out1b"

# 2. Preserve existing sslmode=verify-full and quoted .env value
in2='"postgresql://user:pass@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=verify-full&pgbouncer=true"'
exp2='postgresql://user:pass@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=verify-full'
out2="$(printf '%s' "$in2" | bash "$DRILL_SCRIPT" --normalize-url-only)"
assert_eq "strip surrounding quotes and preserve explicit sslmode" "$exp2" "$out2"

# 3. Localhost URL keeps port and does not force sslmode=require
in3='postgresql://postgres:local@127.0.0.1:5432/pulih_test?schema=pulih_private'
exp3='postgresql://postgres:local@127.0.0.1:5432/pulih_test'
out3="$(printf '%s' "$in3" | bash "$DRILL_SCRIPT" --normalize-url-only)"
assert_eq "localhost strips schema param without forcing sslmode" "$exp3" "$out3"

# 4. Reject invalid scheme
if printf '%s' 'http://example.com/db' | bash "$DRILL_SCRIPT" --normalize-url-only >/dev/null 2>&1; then
  assert_eq "reject non-postgres scheme" "rejected" "accepted"
else
  assert_eq "reject non-postgres scheme" "rejected" "rejected"
fi

# 5. Reject invalid schema identifier
if BACKUP_SOURCE_URL="$in3" bash "$DRILL_SCRIPT" --schema 'pulih;DROP' >/dev/null 2>&1; then
  assert_eq "reject unsafe schema name" "rejected" "accepted"
else
  assert_eq "reject unsafe schema name" "rejected" "rejected"
fi

# 6. Reject missing env file
if bash "$DRILL_SCRIPT" --env-file /nonexistent/pulih-missing.env >/dev/null 2>&1; then
  assert_eq "reject missing env file" "rejected" "accepted"
else
  assert_eq "reject missing env file" "rejected" "rejected"
fi

# 7. Syntax check both operational scripts
bash -n "$DRILL_SCRIPT"
bash -n "${SCRIPT_DIR}/vps-health-check.sh"
assert_eq "bash -n syntax check passes for both scripts" "0" "0"

echo "Summary: PASS=${PASS} FAIL=${FAIL}"
[ "$FAIL" -eq 0 ]
