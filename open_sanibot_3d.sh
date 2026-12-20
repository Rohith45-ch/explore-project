#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="/home/rishiraj/Chitti Robo"
CAD_DIR="${ROOT_DIR}/cad/sh_wr1_x1_cad"
URL="http://127.0.0.1:4173/"

UID_NUM="$(id -u)"
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/${UID_NUM}}"
export DBUS_SESSION_BUS_ADDRESS="${DBUS_SESSION_BUS_ADDRESS:-unix:path=${XDG_RUNTIME_DIR}/bus}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-0}"

check_up() {
  node -e "fetch('${URL}').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
}

if ! check_up; then
  nohup npm --prefix "$CAD_DIR" run preview >/tmp/sanibot_x1_server.log 2>&1 &
  for _ in $(seq 1 25); do
    if check_up; then
      break
    fi
    sleep 0.2
  done
fi

if ! check_up; then
  echo "Failed to start server. Check /tmp/sanibot_x1_server.log" >&2
  cat /tmp/sanibot_x1_server.log >&2 || true
  exit 1
fi

if command -v google-chrome >/dev/null 2>&1; then
  nohup google-chrome "$URL" >/dev/null 2>&1 &
elif command -v xdg-open >/dev/null 2>&1; then
  nohup xdg-open "$URL" >/dev/null 2>&1 &
fi

echo "SANIBOT-X1 3D Studio is running at: $URL"
