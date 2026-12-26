#!/usr/bin/env bash
set -eu
umask 077
if [ "$#" != 8 ]; then
  echo "bash replay.sh PROFILE58 OVERLAY58 CHECKS57 WORK57 RECOVERY SEED CHECKS56 NEW_PRIVATE_DIRECTORY" >&2
  exit 2
fi
here=$(cd "$(dirname "$0")" && pwd)
runs=$8
mkdir "$runs"
new=$runs/overlay
node "$here/prepare.mjs" "$1" "$2" "$3" "$4" "$5" "$6" "$new"
node "$here/proof.mjs" "$4" "$new" "$runs/proof.json"
node "$1/native.mjs" on ride "$3" "$4" "$5" "$6" "$2" "$runs/base-ride"
node "$new/native.mjs" on ride "$3" "$4" "$5" "$6" "$new" "$runs/on-ride"
node "$1/native.mjs" on raw "$3" "$4" "$5" "$6" "$2" "$runs/base-raw"
node "$new/native.mjs" on raw "$3" "$4" "$5" "$6" "$new" "$runs/on-raw"
node "$here/audit.mjs" on "$new" "$new" "$3" "$4" "$5" "$6" "$runs/enabled-audit"
node "$here/audit.mjs" off "$new" "$new" "$3" "$4" "$5" "$6" "$runs/disabled-audit"
bash "$here/bench.sh" "$1" "$2" "$new" "$3" "$4" "$5" "$6" "$7" "$runs/serial"
node "$here/compare.mjs" "$runs"
