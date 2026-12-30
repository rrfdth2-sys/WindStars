#!/usr/bin/env bash
# One non-blocking attempt, shared render lock held through context shutdown.
set -euo pipefail
umask 077
driver="$(realpath "$(dirname "$0")/touch.mjs")"
cd "$M"
test ! -e render-status.log
test ! -e web-touch
node --check "$driver"
(
  if ! flock --exclusive --nonblock 9; then
    echo "HOLD shared renderer busy. Web NOT RUN."
    exit 0
  fi
  ram=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
  disk=$(df -Pm "$M"|awk 'NR==2{print $4}')
  echo "Available RAM $ram MiB, disk $disk MiB"
  if test "$ram" -lt 5000 || test "$disk" -lt 1200; then
    echo "HOLD insufficient headroom. Web NOT RUN."
    exit 0
  fi
  if ps -eo stat,comm | awk '$1 !~ /^Z/ && $2 ~ /^(chrome|chrome-headless|headless_shell|chromium|firefox|msedge|chromium-browser)$/ {found=1} END{exit !found}'; then
    echo "HOLD another browser in use. Web NOT RUN."
    exit 0
  fi
  mkdir "$M/tmp"
  export TMPDIR="$M/tmp"
  echo "Opening one fresh Mirror Web entry."
  nice -n 17 ionice -c 3 taskset -c 0-4 node "$driver" "$M/isolated/web1/runner" "$M/web-touch" "$CHROMIUM_BIN" > "$M/browser.log" 2>&1
  echo "Closed the test browser."
) 9</tmp/windstars-render-serial.lock | tee "$M/render-status.log"
