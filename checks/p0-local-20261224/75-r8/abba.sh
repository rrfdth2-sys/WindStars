#!/usr/bin/env bash
# One serial block, no browser, no renderer. Use a fresh temporary output.
set -euo pipefail
umask 077
here=$(cd "$(dirname "$0")" && pwd)
checks=$1
drivers=$2
a=$3
b=$4
rec=$5
seed=$6
work=$7
mkdir "$work"
for item in A1 B1 B2 A2; do
  arm=${item:0:1}
  root=$a
  if [[ $arm = B ]]; then root=$b; fi
  dest="$work/$item"
  test "$(df -Pm "$work" | awk 'END {print $4}')" -gt 400
  test "$(awk '/^MemAvailable/{print $2}' /proc/meminfo)" -gt 2300000
  printf '%s %s ' "$(date -u +%FT%TZ)" "$item"
  timeout 100s node "$here/native.mjs" "$arm" run "$checks" "$drivers" "$root" "$rec" "$seed" "$dest" >"$dest.log" 2>&1 || { tail -35 "$dest.log";exit 1; }
  printf '%s\n' "$(date -u +%FT%TZ)"
done
