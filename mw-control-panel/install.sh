#!/usr/bin/env bash
set -Eeuo pipefail

APP_NAME=mw-control-panel
APP_ROOT=/opt/apps/mw-control-panel
STATE_DIR=/var/lib/mw-control-panel
CONFIG_DIR=/etc/mw-control-panel
RUNTIME_ENV="$CONFIG_DIR/runtime.env"
SYSTEMD_DIR=/etc/systemd/system
MODE=tunnel

usage() {
  cat <<'EOF'
Usage: sudo ./install.sh [--no-tunnel|--named-tunnel]

  --no-tunnel       Install and build services without starting Cloudflare Tunnel.
  --named-tunnel    Start a Cloudflare named tunnel using TUNNEL_TOKEN or CF_TUNNEL_TOKEN.
EOF
}

while (($#)); do
  case "$1" in
    --no-tunnel) MODE=no-tunnel ;;
    --named-tunnel) MODE=named-tunnel ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
  shift
done

[[ $EUID -eq 0 ]] || { echo "Run this installer with sudo or as root." >&2; exit 1; }

if [[ -r /etc/os-release ]]; then
  . /etc/os-release
  [[ "${ID:-}" == debian ]] || echo "Warning: this installer targets Debian 12; continuing." >&2
else
  echo "Cannot detect the operating system." >&2; exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg build-essential pkg-config libssl-dev openssl rsync

# Node.js 22 (idempotent repository setup)
install -d -m 0755 /etc/apt/keyrings
if [[ ! -s /etc/apt/keyrings/nodesource.gpg ]]; then
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor --batch --yes -o /etc/apt/keyrings/nodesource.gpg
fi
cat >/etc/apt/sources.list.d/nodesource.sources <<'EOF'
Types: deb
URIs: https://deb.nodesource.com/node_22.x
Suites: nodistro
Components: main
Signed-By: /etc/apt/keyrings/nodesource.gpg
EOF
apt-get update
apt-get install -y nodejs

node_major=$(node -p 'process.versions.node.split(".")[0]')
[[ "$node_major" == 22 ]] || { echo "Node 22 is required; installed major is $node_major." >&2; exit 1; }

# Rust stable, installed for root and usable by system builds.
if ! command -v rustc >/dev/null 2>&1; then
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --default-toolchain stable
fi
export PATH="/root/.cargo/bin:$PATH"
rustup toolchain install stable
rustup default stable

install -d -m 0755 "$APP_ROOT" "$STATE_DIR" "$CONFIG_DIR"
chmod 0750 "$STATE_DIR"

if ! getent passwd mw-control >/dev/null; then
  useradd --system --home-dir /nonexistent --shell /usr/sbin/nologin mw-control
fi

# Copy the repository into the runtime without copying its Git metadata.
SOURCE_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
rsync -a --delete --exclude='.git/' --exclude='node_modules/' --exclude='target/' --exclude='.env' "$SOURCE_DIR/" "$APP_ROOT/"
chown -R mw-control:mw-control "$APP_ROOT" "$STATE_DIR"
chmod 0750 "$STATE_DIR"

# Generate secrets once; preserve existing values on repeated runs.
if [[ ! -f "$RUNTIME_ENV" ]]; then
  umask 077
  cat >"$RUNTIME_ENV" <<EOF
PANEL_USERNAME=admin
PANEL_PASSWORD=$(openssl rand -hex 32)
PANEL_SESSION_SECRET=$(openssl rand -hex 32)
MW_AGENT_SECRET=$(openssl rand -hex 32)
CF_API_TOKEN=
CF_ACCOUNT_ID=
CF_ZONE_ID=
CF_ZONE_NAME=
CF_TUNNEL_ID=
TUNNEL_TOKEN=
PANEL_PUBLIC_URL=
MW_APP_ROOT=$APP_ROOT
MW_SQLITE_DIR=$STATE_DIR
EOF
fi
chmod 0600 "$RUNTIME_ENV"
chown root:root "$RUNTIME_ENV"

# Add a secret key only when absent, never overwrite an existing runtime secret.
ensure_env_key() {
  local key=$1 value=$2
  if ! grep -qE "^${key}=" "$RUNTIME_ENV"; then
    printf '%s=%s\n' "$key" "$value" >>"$RUNTIME_ENV"
  fi
}
ensure_env_key PANEL_PASSWORD "$(openssl rand -hex 32)"
ensure_env_key PANEL_SESSION_SECRET "$(openssl rand -hex 32)"
ensure_env_key MW_AGENT_SECRET "$(openssl rand -hex 32)"
ensure_env_key MW_APP_ROOT "$APP_ROOT"
ensure_env_key MW_SQLITE_DIR "$STATE_DIR"
ensure_env_key TUNNEL_TOKEN ""

# Build Rust agent if its manifest is present.
if [[ -f "$APP_ROOT/apps/agent/Cargo.toml" ]]; then
  cargo build --manifest-path "$APP_ROOT/apps/agent/Cargo.toml" --release
fi

# Build the npm workspaces at the installed location.
cd "$APP_ROOT"
if [[ -f package-lock.json ]]; then
  npm ci
else
  npm install
fi
npm run build --workspaces --if-present

install -d -m 0755 "$SYSTEMD_DIR"
install -m 0644 "$SOURCE_DIR/systemd/mw-agent.service" "$SYSTEMD_DIR/mw-agent.service"
install -m 0644 "$SOURCE_DIR/systemd/mw-api.service" "$SYSTEMD_DIR/mw-api.service"
install -m 0644 "$SOURCE_DIR/systemd/mw-web.service" "$SYSTEMD_DIR/mw-web.service"
install -m 0644 "$SOURCE_DIR/systemd/cloudflared.service" "$SYSTEMD_DIR/cloudflared.service"

systemctl daemon-reload
systemctl enable --now mw-agent.service mw-api.service mw-web.service

if [[ "$MODE" == named-tunnel ]]; then
  apt-get install -y cloudflared
  if ! grep -qE '^TUNNEL_TOKEN=[^[:space:]#].+' "$RUNTIME_ENV"; then
    if grep -qE '^CF_TUNNEL_TOKEN=[^[:space:]#].+' "$RUNTIME_ENV"; then
      cf_token=$(sed -n 's/^CF_TUNNEL_TOKEN=//p' "$RUNTIME_ENV" | tail -n1)
      sed -i '/^TUNNEL_TOKEN=/d' "$RUNTIME_ENV"
      printf 'TUNNEL_TOKEN=%s\n' "$cf_token" >>"$RUNTIME_ENV"
    else
      echo "Named tunnel requested, but TUNNEL_TOKEN or CF_TUNNEL_TOKEN is empty in $RUNTIME_ENV." >&2
      echo "Add the Cloudflare tunnel token, then run: systemctl restart cloudflared.service" >&2
      exit 1
    fi
  fi
  chmod 0600 "$RUNTIME_ENV"
  systemctl daemon-reload
  systemctl enable --now cloudflared.service
elif [[ "$MODE" == no-tunnel ]]; then
  systemctl disable --now cloudflared.service >/dev/null 2>&1 || true
else
  systemctl disable --now cloudflared.service >/dev/null 2>&1 || true
fi

systemctl is-active --quiet mw-agent.service
systemctl is-active --quiet mw-api.service
systemctl is-active --quiet mw-web.service

cat <<EOF
MW Control Panel installed at $APP_ROOT
State directory: $STATE_DIR
Runtime environment: $RUNTIME_ENV (root-readable, mode 0600)
Services: mw-agent.service, mw-api.service, mw-web.service
Tunnel: $MODE
EOF
