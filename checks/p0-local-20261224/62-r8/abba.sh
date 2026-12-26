#!/usr/bin/env bash
set -eu
umask 077
if [ "$#" -ne 8 ]; then
  echo "bash abba.sh CHECKS57 NATIVE61 WORK61 WORK62 REC SEED CHECKS56 NEW_OUT" >&2
  exit 1
fi
out=$8
mkdir "$out"
# Isolated processes, fresh caches, one CPU experiment at a time.
for lane in grass slope
do
  for trial in A1 B1 B2 A2
  do
    echo "$lane-$trial"
    node "$(dirname "$0")/native.mjs" "${trial:0:1}" "$lane" "$1" "$2" "$3" "$4" "$5" "$6" "$7" "$out/$lane-$trial"
  done
done
