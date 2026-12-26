#!/usr/bin/env bash
# After overlay.mjs. Keep private files outside the installation and the public checks tree.
set -eu
umask 077
if [ "$#" -ne 6 ]; then
  echo 'bash replay.sh CHECKS57 WORK57 RECOVERY SEED CHECKS_P0_56 OUT' >&2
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
for run in original-dash-1 on-dash-2 off-dash-1 original-spawn-1 on-spawn-1 on-fault-1 on-raw-1 on-brake-1 on-mine-1
do
  IFS=- read -r version lane index <<< "$run"
  node "$here/native.mjs" "$version" "$lane" "$checks" "$work" "$rec" "$seed" "$out/ov1" "$out/$run"
done
for scene in wall-1 slope-1 lake-1 gallery-2 blocked-1
do
  for version in original on
  do
    node "$here/field.mjs" "$version" "${scene%-*}" "$checks" "$work" "$rec" "$seed" "$p0" "$out/ov1" "$out/$version-$scene"
  done
done
node "$here/review.mjs" "$checks" "$out" "$out/results1"
cmp "$here/native.json" "$out/results1/native.json"
cmp "$here/gameplay.json" "$out/results1/gameplay.json"
