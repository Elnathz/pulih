#!/usr/bin/env bash
# Temporary-file unit tests for authorized_keys merge/replace logic in bootstrap-vps.sh.
# Uses synthetic dummy keys only (no real credentials or SSH keys).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=infra/scripts/bootstrap-vps.sh
source "${SCRIPT_DIR}/bootstrap-vps.sh"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "${TMP_DIR}"' EXIT

KEY_1="AAAAC3NzaC1lZDI1NTE5AAAAISyntheticTestKeyOne0000000001"
KEY_2="AAAAC3NzaC1lZDI1NTE5AAAAISyntheticTestKeyTwo0000000002"
KEY_3="AAAAC3NzaC1lZDI1NTE5AAAAISyntheticTestKeyThree00000003"

fail() {
  echo "FAIL: $1" >&2
  exit 1
}

assert_line_count() {
  local file="$1"
  local expected="$2"
  local label="$3"
  local actual
  actual="$(wc -l < "${file}" | tr -d '[:space:]')"
  if [[ "${actual}" != "${expected}" ]]; then
    echo "Expected ${expected} lines, got ${actual} in ${file}:" >&2
    cat "${file}" >&2
    fail "${label}"
  fi
}

assert_contains_exact() {
  local file="$1"
  local expected_line="$2"
  local label="$3"
  if ! grep -Fqx "${expected_line}" "${file}"; then
    echo "Expected exact line not found: ${expected_line}" >&2
    echo "Actual content of ${file}:" >&2
    cat "${file}" >&2
    fail "${label}"
  fi
}

echo "Running Case 1: preserve leading options (including quoted spaces) while adding new key..."
auth1="${TMP_DIR}/auth1"
in1="${TMP_DIR}/in1"
line_opt1="no-port-forwarding,from=\"203.0.113.10\" ssh-ed25519 ${KEY_1} ops@host"
line_opt2="command=\"/usr/bin/env echo ok\",restrict ssh-ed25519 ${KEY_2} backup@host"
line_plain3="ssh-ed25519 ${KEY_3} maintainer2@laptop"
printf '%s\n%s\n' "${line_opt1}" "${line_opt2}" > "${auth1}"
printf '%s\n' "${line_plain3}" > "${in1}"
merge_authorized_keys_file "${auth1}" "${in1}" "merge" >/dev/null
assert_line_count "${auth1}" 3 "Case 1 line count"
assert_contains_exact "${auth1}" "${line_opt1}" "Case 1 preserve from option"
assert_contains_exact "${auth1}" "${line_opt2}" "Case 1 preserve quoted command option"
assert_contains_exact "${auth1}" "${line_plain3}" "Case 1 append new key"

echo "Running Case 2: re-importing same key without options must preserve existing restrictions..."
auth2="${TMP_DIR}/auth2"
in2="${TMP_DIR}/in2"
printf '%s\n' "${line_opt1}" > "${auth2}"
printf 'ssh-ed25519 %s reimported@laptop\n' "${KEY_1}" > "${in2}"
merge_authorized_keys_file "${auth2}" "${in2}" "merge" >/dev/null
assert_line_count "${auth2}" 1 "Case 2 no duplicate"
assert_contains_exact "${auth2}" "${line_opt1}" "Case 2 restrictions preserved"

echo "Running Case 3: deduplicate plain keys and handle CRLF incoming file..."
auth3="${TMP_DIR}/auth3"
in3="${TMP_DIR}/in3"
printf 'ssh-ed25519 %s existing@laptop\n' "${KEY_1}" > "${auth3}"
printf 'ssh-ed25519 %s duplicate@laptop\r\nssh-ed25519 %s new@laptop\r\n' "${KEY_1}" "${KEY_2}" > "${in3}"
merge_authorized_keys_file "${auth3}" "${in3}" "merge" >/dev/null
assert_line_count "${auth3}" 2 "Case 3 deduplicated count"
assert_contains_exact "${auth3}" "ssh-ed25519 ${KEY_1} existing@laptop" "Case 3 keep existing entry"
assert_contains_exact "${auth3}" "ssh-ed25519 ${KEY_2} new@laptop" "Case 3 append new entry without CR"

echo "Running Case 4a: unsupported existing entry aborts merge without modifying file..."
auth4a="${TMP_DIR}/auth4a"
in4a="${TMP_DIR}/in4a"
orig4a="$(printf '%s\n%s\n' "${line_opt1}" "unsupported-token-without-key-material")"
printf '%s\n' "${orig4a}" > "${auth4a}"
printf '%s\n' "${line_plain3}" > "${in4a}"
err4a=""
if err4a="$(merge_authorized_keys_file "${auth4a}" "${in4a}" "merge" 2>&1)"; then
  fail "Case 4a expected merge to fail on unsupported existing entry"
fi
if ! grep -Fq "unsupported or malformed" <<< "${err4a}"; then
  fail "Case 4a expected clear error message, got: ${err4a}"
fi
if [[ "$(cat "${auth4a}")" != "${orig4a}" ]]; then
  fail "Case 4a existing authorized_keys was modified on error"
fi

echo "Running Case 4b: malformed quoted incoming entry aborts without modifying existing file..."
auth4b="${TMP_DIR}/auth4b"
in4b="${TMP_DIR}/in4b"
printf '%s\n' "${line_opt1}" > "${auth4b}"
printf 'command="unterminated ssh-ed25519 %s bad@host\n' "${KEY_3}" > "${in4b}"
if merge_authorized_keys_file "${auth4b}" "${in4b}" "merge" >/dev/null 2>&1; then
  fail "Case 4b expected merge to fail on unterminated quote"
fi
assert_line_count "${auth4b}" 1 "Case 4b existing count untouched"
assert_contains_exact "${auth4b}" "${line_opt1}" "Case 4b existing line untouched"

echo "Running Case 5: explicit replace mode revokes old keys and refuses empty input..."
auth5="${TMP_DIR}/auth5"
in5_valid="${TMP_DIR}/in5_valid"
in5_empty="${TMP_DIR}/in5_empty"
printf '%s\n%s\n' "${line_opt1}" "${line_opt2}" > "${auth5}"
printf '%s\n' "${line_plain3}" > "${in5_valid}"
printf '# only a comment\n\n' > "${in5_empty}"
if merge_authorized_keys_file "${auth5}" "${in5_empty}" "replace" >/dev/null 2>&1; then
  fail "Case 5 expected replace to fail on comment-only file"
fi
assert_line_count "${auth5}" 2 "Case 5 existing untouched on empty replace"
merge_authorized_keys_file "${auth5}" "${in5_valid}" "replace" >/dev/null
assert_line_count "${auth5}" 1 "Case 5 replaced count"
assert_contains_exact "${auth5}" "${line_plain3}" "Case 5 replaced key present"

echo "Running Case 6a: simulated atomic rename (mv) failure preserves existing file and cleans temp files..."
dir6="${TMP_DIR}/case6"
mkdir -p "${dir6}"
auth6="${dir6}/authorized_keys"
in6="${TMP_DIR}/in6"
printf '%s\n' "${line_opt1}" > "${auth6}"
printf '%s\n' "${line_plain3}" > "${in6}"
if (
  mv() { return 1; }
  merge_authorized_keys_file "${auth6}" "${in6}" "merge"
) >/dev/null 2>&1; then
  fail "Case 6a expected merge to fail when atomic mv fails"
fi
assert_line_count "${auth6}" 1 "Case 6a existing count preserved on mv failure"
assert_contains_exact "${auth6}" "${line_opt1}" "Case 6a existing entry preserved on mv failure"
leftover6="$(find "${dir6}" -maxdepth 1 -name '.authorized_keys.*' | wc -l | tr -d '[:space:]')"
if [[ "${leftover6}" != "0" ]]; then
  fail "Case 6a left ${leftover6} temporary file(s) behind after failed write"
fi

echo "Running Case 6b: missing destination directory fails cleanly..."
if merge_authorized_keys_file "${TMP_DIR}/nonexistent_dir/authorized_keys" "${in6}" "merge" >/dev/null 2>&1; then
  fail "Case 6b expected merge to fail when target directory does not exist"
fi

echo "ALL bootstrap-vps.sh authorized_keys tests PASSED."
