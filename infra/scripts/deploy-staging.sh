#!/usr/bin/env bash
# Hardened SSH forced-command deployer for Pulih develop staging (/opt/pulih/staging).
#
# Security design:
# - Intended for authorized_keys entry:
#     restrict,command="/opt/pulih/staging/deploy-staging.sh" ssh-ed25519 <KEY> pulih-staging-ci
# - When invoked via SSH (SSH_ORIGINAL_COMMAND set), STAGING_DIR and DOCKER_BIN are locked to
#   /opt/pulih/staging and docker, ignoring any environment overrides.
# - Accepts ONLY two exact arguments: "<web|api> <ghcr.io/elnathz/pulih-<web|api>@sha256:<64hex>>".
# - Rejects mutable tags (:latest, :develop), wrong repositories, extra args, or shell metacharacters.
# - Never reads or prints api.env or .env secrets.
# - Automatically rolls back .env and the target container if pull, start, or HEALTHCHECK fails.

set -euo pipefail
set -f
umask 077

if [ -n "${SSH_ORIGINAL_COMMAND+x}" ]; then
  STAGING_DIR="/opt/pulih/staging"
  DOCKER_BIN="docker"
  HEALTH_TIMEOUT_SECONDS=60
  HEALTH_POLL_INTERVAL=2
  LOCK_TIMEOUT_SECONDS=120
  raw_cmd="${SSH_ORIGINAL_COMMAND}"
else
  STAGING_DIR="${PULIH_STAGING_DIR:-/opt/pulih/staging}"
  DOCKER_BIN="${PULIH_DOCKER_BIN:-docker}"
  HEALTH_TIMEOUT_SECONDS="${PULIH_HEALTH_TIMEOUT_SECONDS:-60}"
  HEALTH_POLL_INTERVAL="${PULIH_HEALTH_POLL_INTERVAL:-2}"
  LOCK_TIMEOUT_SECONDS="${PULIH_LOCK_TIMEOUT_SECONDS:-120}"
  if [ "$#" -ne 2 ]; then
    echo "Usage: deploy-staging.sh <web|api> <ghcr.io/elnathz/pulih-<service>@sha256:<64hex>>" >&2
    exit 2
  fi
  raw_cmd="$1 $2"
fi

# Strictly parse exactly two single-space-separated tokens without shell expansion or tabs/newlines.
if [[ ! "$raw_cmd" =~ ^(web|api)\ (ghcr\.io/elnathz/pulih-(web|api)@sha256:[0-9a-f]{64})$ ]]; then
  echo "Error: invalid staging deploy command or non-immutable image digest." >&2
  exit 2
fi

service="${BASH_REMATCH[1]}"
image_ref="${BASH_REMATCH[2]}"
repo_service="${BASH_REMATCH[3]}"

if [ "$service" != "$repo_service" ]; then
  echo "Error: target service '${service}' does not match image repository 'pulih-${repo_service}'." >&2
  exit 2
fi

if [ "$service" = "web" ]; then
  compose_service="web-staging"
  env_key="WEB_IMAGE"
  container_name="pulih-web-staging"
else
  compose_service="api-staging"
  env_key="API_IMAGE"
  container_name="pulih-api-staging"
fi

compose_file="${STAGING_DIR}/compose.staging.yml"
env_file="${STAGING_DIR}/.env"
backup_file="${STAGING_DIR}/.env.prev"
lock_file="${STAGING_DIR}/.deploy.lock"
lock_timeout="$LOCK_TIMEOUT_SECONDS"

if [ ! -f "$compose_file" ]; then
  echo "Error: missing ${compose_file}." >&2
  exit 1
fi

if [ ! -f "$env_file" ]; then
  echo "Error: missing ${env_file}." >&2
  exit 1
fi

# Use kernel-managed flock (auto-released by OS on SIGKILL/crash/reboot) on Linux VPS.
# Fallback to atomic mkdir only on minimal test shells without flock (e.g. Git Bash on Windows).
if command -v flock >/dev/null 2>&1; then
  exec 9>"$lock_file"
  if ! flock -w "$lock_timeout" 9; then
    echo "Error: timed out waiting ${lock_timeout}s for staging deploy flock." >&2
    exit 1
  fi
else
  lock_dir="${STAGING_DIR}/.deploy.lock.d"
  waited=0
  while ! mkdir "$lock_dir" 2>/dev/null; do
    waited=$((waited + 1))
    if [ "$waited" -ge "$lock_timeout" ]; then
      echo "Error: timed out waiting ${lock_timeout}s for staging deploy lock." >&2
      exit 1
    fi
    sleep 1
  done
  trap 'rmdir "$lock_dir" 2>/dev/null || true' EXIT
fi

cp "$env_file" "$backup_file"
chmod 600 "$backup_file"

update_env_image() {
  local target_file="$1"
  local key="$2"
  local val="$3"
  local tmp_file
  tmp_file="$(mktemp "${STAGING_DIR}/.env.tmp.XXXXXX")"
  chmod 600 "$tmp_file"

  local found=0
  while IFS= read -r line || [ -n "$line" ]; do
    if [[ "$line" == "${key}="* ]]; then
      printf '%s=%s\n' "$key" "$val" >> "$tmp_file"
      found=1
    else
      printf '%s\n' "$line" >> "$tmp_file"
    fi
  done < "$target_file"

  if [ "$found" -eq 0 ]; then
    printf '%s=%s\n' "$key" "$val" >> "$tmp_file"
  fi

  chmod 600 "$tmp_file"
  mv "$tmp_file" "$target_file"
}

rollback() {
  echo "Deploy failed for staging ${service}; rolling back to previous digest..." >&2
  cp "$backup_file" "$env_file"
  chmod 600 "$env_file"
  (
    cd "$STAGING_DIR"
    "$DOCKER_BIN" compose -f compose.staging.yml --env-file .env up -d --no-deps "$compose_service"
  ) || echo "Warning: rollback command reported an error; inspect staging manually." >&2
}

wait_healthy() {
  local elapsed=0
  local status=""
  while [ "$elapsed" -lt "$HEALTH_TIMEOUT_SECONDS" ]; do
    status="$("$DOCKER_BIN" inspect --format='{{.State.Health.Status}}' "$container_name" 2>/dev/null || echo 'missing')"
    if [ "$status" = "healthy" ]; then
      return 0
    fi
    if [ "$status" = "unhealthy" ]; then
      echo "Error: container ${container_name} became unhealthy." >&2
      return 1
    fi
    sleep "$HEALTH_POLL_INTERVAL"
    elapsed=$((elapsed + HEALTH_POLL_INTERVAL))
  done
  echo "Error: timed out waiting for ${container_name} healthcheck (last status=${status})." >&2
  return 1
}

echo "Updating staging ${service} -> ${image_ref}"
update_env_image "$env_file" "$env_key" "$image_ref"

if ! (
  cd "$STAGING_DIR" \
    && "$DOCKER_BIN" compose -f compose.staging.yml --env-file .env pull "$compose_service" \
    && "$DOCKER_BIN" compose -f compose.staging.yml --env-file .env up -d --no-deps "$compose_service"
); then
  rollback
  exit 1
fi

if ! wait_healthy; then
  rollback
  exit 1
fi

echo "STAGING_DEPLOY_OK service=${service} image=${image_ref}"
