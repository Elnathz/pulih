#!/usr/bin/env bash
# Unit tests for infra/scripts/deploy-staging.sh (WBS 1.12 staging auto-deploy).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_SCRIPT="${SCRIPT_DIR}/deploy-staging.sh"

TMP_ROOT="$(mktemp -d)"
trap 'rm -rf "$TMP_ROOT"' EXIT

VALID_WEB_OLD="ghcr.io/elnathz/pulih-web@sha256:0000000000000000000000000000000000000000000000000000000000000001"
VALID_API_OLD="ghcr.io/elnathz/pulih-api@sha256:0000000000000000000000000000000000000000000000000000000000000002"
VALID_WEB_NEW="ghcr.io/elnathz/pulih-web@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
VALID_API_NEW="ghcr.io/elnathz/pulih-api@sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"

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

setup_env() {
  local dir="$1"
  mkdir -p "$dir"
  cat > "${dir}/compose.staging.yml" <<'EOF'
services: {}
EOF
  cat > "${dir}/.env" <<EOF
API_IMAGE=${VALID_API_OLD}
WEB_IMAGE=${VALID_WEB_OLD}
API_ENV_FILE=./api.env
EOF
  chmod 600 "${dir}/.env"
}

make_mock_docker() {
  local bin_path="$1"
  local mode="$2"
  local log_file="$3"
  cat > "$bin_path" <<EOF
#!/usr/bin/env bash
echo "\$*" >> "${log_file}"
if [ "\$1" = "inspect" ]; then
  if [ "${mode}" = "unhealthy" ]; then
    echo "unhealthy"
  else
    echo "healthy"
  fi
  exit 0
fi
if [ "\$1" = "compose" ] && [ "\$6" = "pull" ] && [ "${mode}" = "pull_fail" ]; then
  exit 1
fi
exit 0
EOF
  chmod +x "$bin_path"
}

# 1. Valid web digest update
CASE1="${TMP_ROOT}/case1"
setup_env "$CASE1"
MOCK1="${TMP_ROOT}/docker1"
LOG1="${TMP_ROOT}/log1"
make_mock_docker "$MOCK1" "ok" "$LOG1"

out1="$(PULIH_STAGING_DIR="$CASE1" PULIH_DOCKER_BIN="$MOCK1" PULIH_HEALTH_TIMEOUT_SECONDS=4 PULIH_HEALTH_POLL_INTERVAL=1 bash "$DEPLOY_SCRIPT" web "$VALID_WEB_NEW")"
assert_eq "web deploy stdout confirms ok" "true" "$([[ "$out1" == *"STAGING_DEPLOY_OK service=web"* ]] && echo true || echo false)"
assert_eq "web deploy targets web-staging service" "true" "$(grep -q 'pull web-staging' "$LOG1" && grep -q 'up -d --no-deps web-staging' "$LOG1" && echo true || echo false)"
assert_eq "web digest updated in .env" "WEB_IMAGE=${VALID_WEB_NEW}" "$(grep '^WEB_IMAGE=' "${CASE1}/.env")"
assert_eq "api digest preserved in .env" "API_IMAGE=${VALID_API_OLD}" "$(grep '^API_IMAGE=' "${CASE1}/.env")"
assert_eq "backup .env.prev kept old web digest" "WEB_IMAGE=${VALID_WEB_OLD}" "$(grep '^WEB_IMAGE=' "${CASE1}/.env.prev")"

# 2. Valid api digest update
out2="$(PULIH_STAGING_DIR="$CASE1" PULIH_DOCKER_BIN="$MOCK1" PULIH_HEALTH_TIMEOUT_SECONDS=4 PULIH_HEALTH_POLL_INTERVAL=1 bash "$DEPLOY_SCRIPT" api "$VALID_API_NEW")"
assert_eq "api deploy stdout confirms ok" "true" "$([[ "$out2" == *"STAGING_DEPLOY_OK service=api"* ]] && echo true || echo false)"
assert_eq "api deploy targets api-staging service" "true" "$(grep -q 'pull api-staging' "$LOG1" && grep -q 'up -d --no-deps api-staging' "$LOG1" && echo true || echo false)"
assert_eq "api digest updated in .env" "API_IMAGE=${VALID_API_NEW}" "$(grep '^API_IMAGE=' "${CASE1}/.env")"
assert_eq "web digest preserved on api deploy" "WEB_IMAGE=${VALID_WEB_NEW}" "$(grep '^WEB_IMAGE=' "${CASE1}/.env")"

# 3. Reject invalid inputs (tags, mismatch, wrong repo, injection, bad service)
for bad_case in \
  "web|ghcr.io/elnathz/pulih-web:develop" \
  "web|ghcr.io/elnathz/pulih-web:latest" \
  "web|${VALID_API_NEW}" \
  "api|${VALID_WEB_NEW}" \
  "web|ghcr.io/evil/pulih-web@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" \
  "web|ghcr.io/elnathz/pulih-web@sha256:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" \
  "web|${VALID_WEB_NEW};id" \
  "caddy|${VALID_WEB_NEW}" \
  "prod|${VALID_WEB_NEW}"; do
  svc="${bad_case%%|*}"
  img="${bad_case#*|}"
  if PULIH_STAGING_DIR="$CASE1" PULIH_DOCKER_BIN="$MOCK1" bash "$DEPLOY_SCRIPT" "$svc" "$img" >/dev/null 2>&1; then
    assert_eq "reject invalid (${svc} ${img})" "rejected" "accepted"
  else
    assert_eq "reject invalid (${svc})" "rejected" "rejected"
  fi
done

# 3b. Reject tab separator via SSH_ORIGINAL_COMMAND (only literal single space allowed)
if SSH_ORIGINAL_COMMAND="$(printf 'web\t%s' "$VALID_WEB_NEW")" bash "$DEPLOY_SCRIPT" >/dev/null 2>&1; then
  assert_eq "reject tab separator in SSH_ORIGINAL_COMMAND" "rejected" "accepted"
else
  assert_eq "reject tab separator in SSH_ORIGINAL_COMMAND" "rejected" "rejected"
fi

# 4. Automatic rollback on unhealthy container
CASE4="${TMP_ROOT}/case4"
setup_env "$CASE4"
MOCK4="${TMP_ROOT}/docker4"
LOG4="${TMP_ROOT}/log4"
make_mock_docker "$MOCK4" "unhealthy" "$LOG4"

if PULIH_STAGING_DIR="$CASE4" PULIH_DOCKER_BIN="$MOCK4" PULIH_HEALTH_TIMEOUT_SECONDS=4 PULIH_HEALTH_POLL_INTERVAL=1 bash "$DEPLOY_SCRIPT" web "$VALID_WEB_NEW" >/dev/null 2>&1; then
  assert_eq "unhealthy deploy returns non-zero" "failed" "succeeded"
else
  assert_eq "unhealthy deploy returns non-zero" "failed" "failed"
fi
assert_eq "rollback restored previous WEB_IMAGE" "WEB_IMAGE=${VALID_WEB_OLD}" "$(grep '^WEB_IMAGE=' "${CASE4}/.env")"

# 5. Automatic rollback on pull failure
CASE5="${TMP_ROOT}/case5"
setup_env "$CASE5"
MOCK5="${TMP_ROOT}/docker5"
LOG5="${TMP_ROOT}/log5"
make_mock_docker "$MOCK5" "pull_fail" "$LOG5"

if PULIH_STAGING_DIR="$CASE5" PULIH_DOCKER_BIN="$MOCK5" PULIH_HEALTH_TIMEOUT_SECONDS=4 PULIH_HEALTH_POLL_INTERVAL=1 bash "$DEPLOY_SCRIPT" api "$VALID_API_NEW" >/dev/null 2>&1; then
  assert_eq "pull_fail deploy returns non-zero" "failed" "succeeded"
else
  assert_eq "pull_fail deploy returns non-zero" "failed" "failed"
fi
assert_eq "rollback restored previous API_IMAGE" "API_IMAGE=${VALID_API_OLD}" "$(grep '^API_IMAGE=' "${CASE5}/.env")"

echo "Summary: ${PASS} passed, ${FAIL} failed"
[ "$FAIL" -eq 0 ]
