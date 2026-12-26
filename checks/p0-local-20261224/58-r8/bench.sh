#!/usr/bin/env bash
# Run after replay.sh. Keep other CPU-heavy jobs off the host until all eight runs finish.
set -eu
umask 077
if [ "$#" -ne 6 ]; then
  echo 'bash bench.sh CHECKS57 WORK57 RECOVERY SEED CHECKS_P0_56 OUT' >&2
  exit 2
fi
checks=$1
work=$2
rec=$3
seed=$4
p0=$5
out=$6
here=$(cd "$(dirname "$0")" && pwd)
test -f "$out/ov1/overlay.json"
test -f "$out/results1/native.json"
for scene in cool wings
do
  for pair in original-1 on-1 on-2 original-2
  do
    node "$here/field.mjs" "${pair%-*}" "$scene" "$checks" "$work" "$rec" "$seed" "$p0" "$out/ov1" "$out/${pair%-*}-$scene-${pair#*-}"
  done
done
for scene in cool wings
do
  for version in original on
  do
    node "$here/field.mjs" "$version" "$scene" "$checks" "$work" "$rec" "$seed" "$p0" "$out/ov1" "$out/$version-$scene-audit" --audit
  done
done
node "$here/timing.mjs" "$out" "$out/results1/timing.json"
for pair in original-3 on-3 on-4 original-4
do
  node "$here/field.mjs" "${pair%-*}" cool "$checks" "$work" "$rec" "$seed" "$p0" "$out/ov1" "$out/${pair%-*}-cool-${pair#*-}"
done
node "$here/q-tail.mjs" "$out" "$out/results1/q-tail.json"
