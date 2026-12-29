#!/usr/bin/env bash
# One non-blocking attempt. Keep the lock open through context shutdown.
set -eu -o pipefail
umask 077
cd "$L"
test ! -e render-status.log
node --check "$L/entry.mjs"
(
 if ! flock --exclusive --nonblock 9; then
   printf 'HOLD shared renderer busy. Web NOT RUN.\n'
   exit 0
 fi
 ram=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
 disk=$(df -Pm "$L" | awk 'NR==2{print $4}')
 printf 'Available RAM %s MiB, disk %s MiB\n' "$ram" "$disk"
 if test "$ram" -lt 4600 || test "$disk" -lt 1200; then
   printf 'HOLD insufficient headroom. Web NOT RUN.\n'
   exit 0
 fi
 if ps -eo stat,comm | awk '$1 !~ /^Z/ && $2 ~ /^(chrome|chrome-headless|headless_shell|chromium|firefox|msedge|chromium-browser)$/ {found=1} END{exit !found}'; then
   printf 'HOLD another browser is active. Web NOT RUN.\n'
   exit 0
 fi
 test ! -e "$L/web-Quad"
 export TMPDIR="$Q/tmp"
 printf 'Starting fresh Quad high-quality production entry.\n'
 nice -n 17 ionice -c 3 taskset -c 0-4 node "$L/entry.mjs" "$QA/review" "$L/web-Quad" 2>&1 |tee "$L/browser.log"
 printf 'Closed production entry.\n'
) 9</tmp/windstars-render-serial.lock | tee "$L/render-status.log"
