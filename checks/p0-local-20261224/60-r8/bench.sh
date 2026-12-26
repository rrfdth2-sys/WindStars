#!/usr/bin/env bash
# Serialized CPU measurements only. R8 private inputs and outputs stay on the host.
set -eu
umask 077
if [ "$#" != 9 ]; then
  echo "bash bench.sh PROFILE58 OVERLAY58 PROFILE60 CHECKS57 WORK57 RECOVERY SEED CHECKS56 NEW_RESULTS" >&2
  exit 2
fi
base=$1
prior=$2
cand=$3
out=$9
mkdir "$out"
for item in base-cool-1 on-cool-1 on-cool-2 base-cool-2 base-slope-1 on-slope-1 on-slope-2 base-slope-2
do
  case "$item" in
    base-*) p=$base; o=$prior ;;
    on-*) p=$cand; o=$cand ;;
  esac
  case "$item" in
    *-cool-*) id=cool ;;
    *-slope-*) id=slope ;;
  esac
  echo "$item"
  node "$p/field.mjs" on "$id" "$4" "$5" "$6" "$7" "$8" "$o" "$out/$item"
done
