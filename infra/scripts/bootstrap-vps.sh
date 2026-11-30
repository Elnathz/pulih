#!/usr/bin/env bash
# Safe two-phase bootstrap and hardening script for the Pulih DEPA Ubuntu VPS (WBS 1.10).
# Reference: docs/SETUP.md section 6.1 and infra/vps-and-dns-plan.md.
#
# Why two phases?
# Phase 1 creates the non-root "deploy" user, installs SSH public keys, configures UFW
# (ports 22/80/443 only), installs Docker Engine + Compose, and prepares /opt/pulih.
# Phase 2 disables root and password SSH ONLY AFTER you verify key-based login as "deploy"
# in a second terminal, preventing accidental server lockout.
#
# Usage on a fresh Ubuntu 24.04 / 22.04 LTS VPS:
#   1. Put Satria's (and Farros's) SSH public keys in /tmp/pulih_authorized_keys
#   2. sudo bash infra/scripts/bootstrap-vps.sh --phase1 --pubkey-file /tmp/pulih_authorized_keys
#   3. Open a SECOND terminal and verify: ssh -i ~/.ssh/pulih_depa_ed25519 deploy@<VPS_IPV4>
#   4. Verify sudo and docker work as deploy, then run:
#      sudo bash infra/scripts/bootstrap-vps.sh --phase2-harden-ssh
#
# Rollback if locked out:
#   Open the DEPA web console, remove /etc/ssh/sshd_config.d/99-pulih-hardening.conf,
#   and run: sudo systemctl reload ssh

set -euo pipefail

DEPLOY_USER="deploy"
DEPLOY_DIR="/opt/pulih"
HARDENING_CONF="/etc/ssh/sshd_config.d/99-pulih-hardening.conf"

usage() {
  cat <<'EOF'
Usage:
  sudo bash bootstrap-vps.sh --phase1 --pubkey-file <path-to-public-keys-file>
  sudo bash bootstrap-vps.sh --phase2-harden-ssh
EOF
}

require_root() {
  if [[ "${EUID}" -ne 0 ]]; then
    echo "Error: run this script as root (with sudo)." >&2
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

setup_deploy_user() {
  local pubkey_file="$1"
  if [[ ! -s "${pubkey_file}" ]]; then
    echo "Error: public key file '${pubkey_file}' does not exist or is empty." >&2
    exit 1
  fi

  if ! id -u "${DEPLOY_USER}" >/dev/null 2>&1; then
    adduser --disabled-password --gecos "Pulih Deploy" "${DEPLOY_USER}"
  fi

  usermod -aG sudo,docker "${DEPLOY_USER}"

  local ssh_dir="/home/${DEPLOY_USER}/.ssh"
  install -d -m 700 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${ssh_dir}"
  install -m 600 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${pubkey_file}" "${ssh_dir}/authorized_keys"

  # Prepare deployment directory owned by deploy (api.env will be chmod 600 here).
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

harden_ssh() {
  local auth_keys="/home/${DEPLOY_USER}/.ssh/authorized_keys"
  if [[ ! -s "${auth_keys}" ]]; then
    echo "Refusing to harden SSH: ${auth_keys} is missing or empty." >&2
    exit 1
  fi

  cat > "${HARDENING_CONF}" <<'EOF'
# Pulih SSH hardening (WBS 1.10)
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
ChallengeResponseAuthentication no
PubkeyAuthentication yes
MaxAuthTries 4
X11Forwarding no
EOF
  chmod 644 "${HARDENING_CONF}"

  # Validate SSH daemon configuration before reloading so we never break sshd.
  if ! sshd -t; then
    echo "Error: sshd config validation failed; removing ${HARDENING_CONF}." >&2
    rm -f "${HARDENING_CONF}"
    exit 1
  fi

  if systemctl list-unit-files | grep -q '^ssh\.service'; then
    systemctl reload ssh
  else
    systemctl reload sshd
  fi

  echo "SSH hardening applied. Effective settings:"
  sshd -T | grep -E '^(permitrootlogin|passwordauthentication|pubkeyauthentication|kbdinteractiveauthentication)'
  echo ""
  echo "Rollback (via DEPA web console if needed):"
  echo "  rm -f ${HARDENING_CONF} && systemctl reload ssh"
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
    echo "NEXT STEP (before Phase 2):"
    echo "  1. Open a SECOND terminal and test key login as '${DEPLOY_USER}'."
    echo "  2. Verify 'docker compose version' works without sudo."
    echo "  3. Only after login succeeds, run: sudo bash $0 --phase2-harden-ssh"
  elif [[ "${mode}" == "phase2" ]]; then
    harden_ssh
  fi
}

main "$@"
