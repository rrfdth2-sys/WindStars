#!/usr/bin/env bash
# Run in a private, new directory. Do not publish RUNS or the materialized scripts.
set -eu
umask 077
if [ "$#" -ne 6 ]; then
  echo 'bash replay-58.1.sh CHECKS57 WORK57 RECOVERY SEED CHECKS_P0_56 NEW_RUNS' >&2
  exit 2
fi
here=$(cd "$(dirname "$0")" && pwd)
out=$6
mkdir "$out"
d="$out/profile"
node "$here/prepare-58.1.mjs" "$d"
node "$d/overlay.mjs" "$1" "$2" "$3" "$4" "$out/ov1"
node "$d/safety.mjs" "$1" "$2" "$3" "$4" "$5" "$out/ov1" "$out/safe1"
node "$d/regions.mjs" "$1" "$2" "$3" "$4" "$out/ov1" "$out/regionProof"
bash "$d/replay.sh" "$@"
for pair in original-1 on-1 on-2 original-2
do
  node "$d/field.mjs" "${pair%-*}" cool "$1" "$2" "$3" "$4" "$5" "$out/ov1" "$out/${pair%-*}-cool-${pair#*-}"
done
node "$d/short-58.1.mjs" "$here" "$out"
