#!/usr/bin/env bash
# A single nonblocking attempt. Test artifacts must go into an empty directory.
set -euo pipefail
umask 077
here=$(realpath "$(dirname "$0")")
test ! -e "$2/guard.log"
test ! -e "$2/trace.jsonl"
test ! -e "$2/meta.json"
(
  if ! flock -n -x 9; then echo "HOLD busy, no browser"; exit 0; fi
  ram=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
  disk=$(df -Pm "$2"|awk 'NR==2{print $4}')
  echo "RAM $ram MiB, disk $disk MiB"
  if test "$ram" -lt 5000 || test "$disk" -lt 1200; then echo "HOLD headroom"; exit 0; fi
  if ps -eo stat,comm | awk '$1 !~ /^Z/ && $2 ~ /^(chrome|chrome-headless|headless_shell|chromium|firefox|chromium-browser)$/ {f=1} END{exit !f}'; then
    echo "HOLD other browser active"; exit 0
  fi
  echo "One local Web entry"
  nice -n 15 ionice -c 3 taskset -c 0-6 timeout -k 15s 335s node --v8-pool-size=1 "$here/touch.mjs" "$@" > "$2/private.log" 2>&1
  echo "Session closed"
) 9>>/tmp/windstars-render-serial.lock | tee "$2/guard.log"
