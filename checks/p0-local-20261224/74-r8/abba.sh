#!/usr/bin/env bash
set -euo pipefail
umask 077
checks=$1
drivers=$2
A=$3
B=$4
rec=$5
seed=$6
out=$7
here=$(dirname "$(realpath "$0")")
mkdir "$out"
for r in 1 2 3; do
  for lane in grass lower; do
    for id in A1 B1 B2 A2; do
      arm=${id:0:1}
      work=$A
      if [ "$arm" = B ]; then work=$B; fi
      run="$r-$lane-$id"
      echo "$run $(date -u +%T)"
      node "$here/replay.mjs" "$arm" "$lane" "$checks" "$drivers" "$work" "$rec" "$seed" "$out/$run" > "$out/$run.log" 2>&1
    done
  done
done
