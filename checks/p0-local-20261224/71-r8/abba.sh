#!/usr/bin/env bash
# Run in fresh processes, no per-query profiling, no rendering within the measurement process.
set -euo pipefail
umask 077
if [ "$#" -ne 7 ]; then
  echo "usage: bash abba.sh CHECKS57 NATIVE65 WORK65 WORK71 REC SEED NEW_DIR" >&2
  exit 2
fi
dir="$(dirname "$0")"
out="$7"
mkdir "$out"
for round in 1 2 3; do
 for lane in lower grass; do
  for item in A1 B1 B2 A2; do
   arm="${item:0:1}"
   work="$3"
   if [ "$arm" = B ]; then work="$4"; fi
   log="$out/$round-$lane-$item.log"
   dest="$out/$round-$lane-$item"
   echo "$round $lane $item"
   node "$dir/replay.mjs" "$arm" "$lane" "$1" "$2" "$work" "$5" "$6" "$dest" >"$log" 2>&1 || { head -25 "$log"; exit 1; }
   grep -F "$arm $lane " "$log"
  done
 done
done

