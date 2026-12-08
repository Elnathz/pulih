#!/usr/bin/env bash
# Lightweight read-only VPS health & threshold check for Pulih DEPA VPS (WBS 6.4 / 7.7, TDD 10).
#
# Thresholds (TDD 10):
# - RAM usage < 80%
# - Disk (/) usage < 80%
# - Active Pulih containers healthy
# - Public HTTPS health endpoints return 200
# Never prints secrets or env files.

set -euo pipefail

MAX_MEM_PCT="${PULIH_MAX_MEM_PCT:-80}"
MAX_DISK_PCT="${PULIH_MAX_DISK_PCT:-80}"
API_HEALTH_URL="${PULIH_API_HEALTH_URL:-https://api-dev.mulaipulih.my.id/api/v1/health}"
WEB_HEALTH_URL="${PULIH_WEB_HEALTH_URL:-https://dev.mulaipulih.my.id/}"

FAIL=0

mem_pct="$(free | awk '/^Mem:/ { printf("%.0f", (($2 - $7) / $2) * 100) }')"
disk_pct="$(df -P / | awk 'NR==2 { gsub(/%/, "", $5); print $5 }')"

echo "checked_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "ram_used_pct=${mem_pct}% (threshold=<${MAX_MEM_PCT}%)"
echo "disk_used_pct=${disk_pct}% (threshold=<${MAX_DISK_PCT}%)"

if [ "$mem_pct" -ge "$MAX_MEM_PCT" ]; then
  echo "ALERT: RAM usage ${mem_pct}% >= ${MAX_MEM_PCT}%" >&2
  FAIL=1
fi

if [ "$disk_pct" -ge "$MAX_DISK_PCT" ]; then
  echo "ALERT: Disk usage ${disk_pct}% >= ${MAX_DISK_PCT}%" >&2
  FAIL=1
fi

while IFS='|' read -r name status health; do
  [ -z "$name" ] && continue
  echo "container=${name} state=${status} health=${health}"
  if [ "$status" != "running" ]; then
    echo "ALERT: container ${name} is not running (${status})" >&2
    FAIL=1
  fi
  if [ "$health" != "none" ] && [ "$health" != "healthy" ]; then
    echo "ALERT: container ${name} health is ${health}" >&2
    FAIL=1
  fi
done < <(docker ps -a --filter 'name=^/pulih-' --format '{{.Names}}|{{.State}}|{{if .State}}{{end}}' | while IFS='|' read -r cname cstate _; do
  chealth="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$cname")"
  printf '%s|%s|%s\n' "$cname" "$cstate" "$chealth"
done)

api_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "$API_HEALTH_URL" || echo '000')"
web_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "$WEB_HEALTH_URL" || echo '000')"
echo "api_health_http=${api_code} (${API_HEALTH_URL})"
echo "web_health_http=${web_code} (${WEB_HEALTH_URL})"

if [ "$api_code" != "200" ]; then
  echo "ALERT: API health check returned HTTP ${api_code}" >&2
  FAIL=1
fi

if [ "$web_code" != "200" ]; then
  echo "ALERT: Web health check returned HTTP ${web_code}" >&2
  FAIL=1
fi

if [ "$FAIL" -ne 0 ]; then
  echo "VPS_HEALTH_FAIL" >&2
  exit 1
fi

echo "VPS_HEALTH_OK"
