#!/usr/bin/env bash
# Safe two-phase bootstrap and hardening script for the Pulih DEPA Ubuntu VPS (WBS 1.10).
# Reference: docs/SETUP.md section 6.1 and infra/vps-and-dns-plan.md.
#
# Why two phases?
# - Phase 1 installs base packages + Docker, creates the non-root "deploy" user
#   (without a Unix password), merges SSH public keys without wiping existing
#   maintainers, configures UFW (22/80/443 only), and prepares /opt/pulih.
# - Phase 2 enforces OpenSSH hardening via an early drop-in (01-pulih-hardening.conf),
#   verifies effective sshd -T settings BEFORE reloading, and restores previous config
#   automatically if validation, effective checks, or reload fail.
#
# Usage on a fresh Ubuntu LTS VPS (run BOTH Phase 1 and Phase 2 from the initial root
# admin session, keeping that session open until key login is re-verified):
#   1. Put active SSH public key(s) in /tmp/pulih_authorized_keys
#   2. bash infra/scripts/bootstrap-vps.sh --phase1 --pubkey-file /tmp/pulih_authorized_keys
#   3. Open a SECOND terminal and test key login as deploy (do NOT run sudo whoami):
#        ssh -i ~/.ssh/pulih_depa_ed25519 deploy@<VPS_IPV4>
#      Inside that terminal, verify: whoami, docker compose version, ls -ld /opt/pulih
#   4. Back in the initial root session, run:
#        bash infra/scripts/bootstrap-vps.sh --phase2-harden-ssh
#   5. Before closing the initial root session, verify a fresh key login (and the
#      second maintainer's key once added) succeeds in another terminal.
#
# Explicit key revocation / full replacement (when removing an old maintainer key):
#   bash infra/scripts/bootstrap-vps.sh --replace-authorized-keys --pubkey-file /tmp/active_keys
#
# Rollback if locked out:
#   Open the DEPA web console, remove /etc/ssh/sshd_config.d/01-pulih-hardening.conf,
#   and run: systemctl reload ssh || systemctl reload sshd

set -euo pipefail

DEPLOY_USER="deploy"
DEPLOY_DIR="/opt/pulih"
# Use 01- prefix so Pulih hardening is evaluated before Ubuntu cloud-init drop-ins
# (such as 50-cloud-init.conf), since OpenSSH applies first-match-wins semantics.
HARDENING_CONF="/etc/ssh/sshd_config.d/01-pulih-hardening.conf"

usage() {
  cat <<'EOF'
Usage (run as root from the initial admin session):
  bash bootstrap-vps.sh --phase1 --pubkey-file <path-to-public-keys-file>
  bash bootstrap-vps.sh --phase2-harden-ssh
  bash bootstrap-vps.sh --replace-authorized-keys --pubkey-file <path-to-all-active-keys-file>
EOF
}

require_root() {
  if [[ "${EUID}" -ne 0 ]]; then
    echo "Error: run this script from the root admin session." >&2
    exit 1
  fi
}

require_ubuntu() {
  if [[ ! -r /etc/os-release ]]; then
    echo "Error: cannot detect OS (/etc/os-release missing)." >&2
    exit 1
  fi
  # shellcheck disable=SC1091
  source /etc/os-release
  if [[ "${ID:-}" != "ubuntu" ]]; then
    echo "Error: expected Ubuntu LTS, detected '${ID:-unknown}'." >&2
    exit 1
  fi
  echo "Detected OS: ${PRETTY_NAME:-Ubuntu}"
}

extract_valid_pubkeys() {
  local src_file="$1"
  awk '
    /^[[:space:]]*$/ || /^[[:space:]]*#/ { next }
    $1 ~ /^(ssh-|sk-ssh-|ecdsa-sha2-)/ && $2 != "" { print $0 }
  ' "${src_file}"
}

dedupe_pubkeys() {
  awk '
    /^[[:space:]]*$/ || /^[[:space:]]*#/ { next }
    $1 ~ /^(ssh-|sk-ssh-|ecdsa-sha2-)/ && $2 != "" {
      key = $1 " " $2
      if (!(key in seen)) {
        seen[key] = 1
        print $0
      }
    }
  '
}

install_base_and_docker() {
  export DEBIAN_FRONTEND=noninteractive
  apt-get update
  apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    gnupg \
    ufw \
    unattended-upgrades

  # Enable automatic security updates so OS packages stay patched through finals.
  dpkg-reconfigure -f noninteractive unattended-upgrades

  # Install Docker Engine and Compose plugin from Docker's official Ubuntu repository.
  if ! command -v docker >/dev/null 2>&1; then
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
    chmod a+r /etc/apt/keyrings/docker.asc

    local arch codename
    arch="$(dpkg --print-architecture)"
    # shellcheck disable=SC1091
    codename="$(. /etc/os-release && echo "${VERSION_CODENAME}")"
    echo \
      "deb [arch=${arch} signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${codename} stable" \
      > /etc/apt/sources.list.d/docker.list

    apt-get update
    apt-get install -y --no-install-recommends \
      docker-ce \
      docker-ce-cli \
      containerd.io \
      docker-compose-plugin
    systemctl enable --now docker
  else
    echo "Docker is already installed: $(docker --version)"
  fi
}

update_authorized_keys() {
  local pubkey_file="$1"
  local mode="$2" # "merge" or "replace"

  if [[ ! -s "${pubkey_file}" ]]; then
    echo "Error: public key file '${pubkey_file}' does not exist or is empty." >&2
    exit 1
  fi

  local valid_count
  valid_count="$(extract_valid_pubkeys "${pubkey_file}" | wc -l | tr -d '[:space:]')"
  if [[ "${valid_count}" -lt 1 ]]; then
    echo "Error: '${pubkey_file}' contains no valid SSH public keys." >&2
    exit 1
  fi

  local ssh_dir="/home/${DEPLOY_USER}/.ssh"
  local auth_keys="${ssh_dir}/authorized_keys"
  install -d -m 700 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${ssh_dir}"

  local tmp_keys
  tmp_keys="$(mktemp)"
  trap 'rm -f "${tmp_keys}"' RETURN

  if [[ "${mode}" == "merge" && -f "${auth_keys}" ]]; then
    cat "${auth_keys}" "${pubkey_file}" | dedupe_pubkeys > "${tmp_keys}"
  else
    dedupe_pubkeys < "${pubkey_file}" > "${tmp_keys}"
  fi

  local final_count
  final_count="$(wc -l < "${tmp_keys}" | tr -d '[:space:]')"
  if [[ "${final_count}" -lt 1 ]]; then
    echo "Error: resulting authorized_keys would be empty; aborting." >&2
    exit 1
  fi

  install -m 600 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${tmp_keys}" "${auth_keys}"
  echo "Updated ${auth_keys} (mode=${mode}, active_keys=${final_count})."
}

setup_deploy_user() {
  local pubkey_file="$1"

  if ! id -u "${DEPLOY_USER}" >/dev/null 2>&1; then
    adduser --disabled-password --gecos "Pulih Deploy" "${DEPLOY_USER}"
  fi

  # Daily deployment uses the docker group without sudo. Avoid blanket NOPASSWD sudoers.
  usermod -aG docker "${DEPLOY_USER}"

  # Merge by default so re-running Phase 1 preserves existing maintainers and deduplicates keys.
  update_authorized_keys "${pubkey_file}" "merge"

  # Prepare deployment directory owned by deploy (api.env and .env will be chmod 600 here).
  install -d -m 750 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${DEPLOY_DIR}"
  echo "Configured user '${DEPLOY_USER}' and directory '${DEPLOY_DIR}'."
}

configure_firewall() {
  # Minimum ports only: rate-limited SSH (22), HTTP/ACME (80), HTTPS/WSS (443).
  # Ports 3001 (NestJS) and 5432/6543 (PostgreSQL) stay closed from the public internet.
  ufw default deny incoming
  ufw default allow outgoing
  ufw limit 22/tcp comment 'Rate-limited SSH'
  ufw allow 80/tcp comment 'HTTP and ACME challenge for Caddy'
  ufw allow 443/tcp comment 'HTTPS and WSS for Caddy'
  ufw --force enable
  ufw status verbose
}

reload_sshd() {
  systemctl reload ssh 2>/dev/null || systemctl reload sshd 2>/dev/null
}

harden_ssh() {
  local auth_keys="/home/${DEPLOY_USER}/.ssh/authorized_keys"
  if [[ ! -s "${auth_keys}" ]]; then
    echo "Refusing to harden SSH: ${auth_keys} is missing or empty." >&2
    exit 1
  fi

  local backup_conf=""
  local had_prev="false"
  if [[ -f "${HARDENING_CONF}" ]]; then
    had_prev="true"
    backup_conf="$(mktemp)"
    cp -p "${HARDENING_CONF}" "${backup_conf}"
  fi

  restore_ssh_conf() {
    if [[ "${had_prev}" == "true" && -n "${backup_conf}" && -f "${backup_conf}" ]]; then
      cp -p "${backup_conf}" "${HARDENING_CONF}"
    else
      rm -f "${HARDENING_CONF}"
    fi
    cleanup_backup
  }

  cleanup_backup() {
    if [[ -n "${backup_conf}" && -f "${backup_conf}" ]]; then
      rm -f "${backup_conf}"
    fi
  }
  trap cleanup_backup RETURN

  cat > "${HARDENING_CONF}" <<'EOF'
# Pulih SSH hardening (WBS 1.10)
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 4
X11Forwarding no
EOF
  chmod 644 "${HARDENING_CONF}"

  # 1. Validate syntax before reload.
  if ! sshd -t; then
    echo "Error: sshd syntax check failed; restoring previous SSH config." >&2
    restore_ssh_conf
    exit 1
  fi

  # 2. Verify effective runtime directives BEFORE reload (catches earlier drop-in overrides).
  local effective
  if ! effective="$(sshd -T)"; then
    echo "Error: failed to read effective sshd -T config; restoring previous SSH config." >&2
    restore_ssh_conf
    exit 1
  fi

  local required
  for required in \
    "permitrootlogin no" \
    "passwordauthentication no" \
    "kbdinteractiveauthentication no" \
    "pubkeyauthentication yes"; do
    if ! grep -Fqx "${required}" <<< "${effective}"; then
      echo "Error: effective sshd config does not match '${required}'." >&2
      echo "Check earlier files in /etc/ssh/sshd_config.d/ or /etc/ssh/sshd_config." >&2
      restore_ssh_conf
      exit 1
    fi
  done

  # 3. Reload SSH daemon without piped grep (avoids SIGPIPE under pipefail).
  if ! reload_sshd; then
    echo "Error: failed to reload SSH daemon; restoring previous SSH config." >&2
    restore_ssh_conf
    exit 1
  fi

  echo "SSH hardening applied and verified via ${HARDENING_CONF}. Effective settings:"
  grep -E '^(permitrootlogin|passwordauthentication|pubkeyauthentication|kbdinteractiveauthentication) ' <<< "${effective}"
  echo ""
  echo "IMPORTANT: Keep this root admin session open until you verify a fresh SSH key"
  echo "login as '${DEPLOY_USER}' (and the second maintainer key once installed) in another terminal."
  echo ""
  echo "Rollback (via DEPA web console if needed):"
  echo "  rm -f ${HARDENING_CONF} && (systemctl reload ssh || systemctl reload sshd)"
}

main() {
  local mode=""
  local pubkey_file=""

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --phase1)
        mode="phase1"
        shift
        ;;
      --phase2-harden-ssh)
        mode="phase2"
        shift
        ;;
      --replace-authorized-keys)
        mode="replace-keys"
        shift
        ;;
      --pubkey-file)
        pubkey_file="${2:-}"
        shift 2
        ;;
      -h|--help)
        usage
        exit 0
        ;;
      *)
        echo "Unknown argument: $1" >&2
        usage
        exit 1
        ;;
    esac
  done

  if [[ -z "${mode}" ]]; then
    usage
    exit 1
  fi

  require_root
  require_ubuntu

  if [[ "${mode}" == "phase1" ]]; then
    if [[ -z "${pubkey_file}" ]]; then
      echo "Error: --phase1 requires --pubkey-file <path>." >&2
      exit 1
    fi
    install_base_and_docker
    setup_deploy_user "${pubkey_file}"
    configure_firewall
    echo ""
    echo "Phase 1 complete."
    echo "NEXT STEP (keep this root session open before Phase 2):"
    echo "  1. Open a SECOND terminal and test key login as '${DEPLOY_USER}'."
    echo "  2. In that '${DEPLOY_USER}' terminal, verify 'whoami', 'docker compose version',"
    echo "     and 'ls -ld ${DEPLOY_DIR}' work without sudo."
    echo "  3. Only after key login succeeds, run Phase 2 from THIS root session:"
    echo "       bash $0 --phase2-harden-ssh"
  elif [[ "${mode}" == "phase2" ]]; then
    harden_ssh
  elif [[ "${mode}" == "replace-keys" ]]; then
    if [[ -z "${pubkey_file}" ]]; then
      echo "Error: --replace-authorized-keys requires --pubkey-file <path>." >&2
      exit 1
    fi
    if ! id -u "${DEPLOY_USER}" >/dev/null 2>&1; then
      echo "Error: user '${DEPLOY_USER}' does not exist yet; run --phase1 first." >&2
      exit 1
    fi
    update_authorized_keys "${pubkey_file}" "replace"
  fi
}

main "$@"
