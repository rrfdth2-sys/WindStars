#!/usr/bin/env bash
# Functional comparisons are deliberately kept out of ABBA.
set -euo pipefail
umask 077
if [ "$#" -ne 7 ]; then
 echo "usage: bash safety.sh CHECKS57 NATIVE65 WORK65 WORK71 REC SEED NEW_DIR" >&2
 exit 2
fi
dir="$(dirname "$0")"
out="$7"
mkdir "$out"
for lane in guard cross fault shape jump brake ride; do
 for arm in A B; do
  work="$3"
  if [ "$arm" = B ]; then work="$4"; fi
  echo "$arm $lane"
  node "$dir/replay.mjs" "$arm" "$lane" "$1" "$2" "$work" "$5" "$6" "$out/$arm-$lane" > "$out/$arm-$lane.log" 2>&1 || { tail -32 "$out/$arm-$lane.log"; exit 1; }
 done
done
