#!/usr/bin/env bash
# Linux, isolated disposable R8 input with dependencies already installed.
# No download or upload. The generated private workspace contains assets.
set -euo pipefail
umask 077
S=$(cd "$(dirname "$0")" && pwd)
if (( $# == 0 )); then
  exec node "$S/review.mjs"
fi
if (( $# != 5 )); then
  echo 'bash replay.sh CLEAN_R8 C03_CHECKOUT PRIVATE_RECOVERY CHROMIUM PRIVATE_WORK_PARENT' >&2
  exit 2
fi
R8=$(realpath -e "$1")
C03=$(realpath -e "$2")
REC=$(realpath -e "$3")
CHROMIUM_BIN=$(realpath -e "$4")
export CHROMIUM_BIN
test -x "$CHROMIUM_BIN"
work=$(realpath -e "$5")
test -d "$work"
for parent in "$R8" "$REC" "$C03" "$S"; do
  case "$work/" in "$parent/"*) echo 'Choose an independent private work parent.' >&2;exit 2;; esac
done
W=$(mktemp -d "$work/p0-55.XXXXXXXX")
echo "Private work directory $W" >&2
node "$S/prepare.mjs" "$R8" "$W/stage" > "$W/source.json"
node "$S/prepare.mjs" "$R8" "$W/repeat" > "$W/repeat.json"
cmp "$W/source.json" "$W/repeat.json"
C="$W/stage/candidate"
node "$S/types.mjs" "$C" "$W/source.json" > "$W/types.json"
node "$S/../54-r8/tiles.mjs" "$C" > "$W/tiles.json"
node "$S/build.mjs" seed "$C03" "$C" "$REC" "$W/seed.json"
node "$S/build.mjs" clean "$C03" "$R8" "$REC" "$W/clean"
for v in clean 53 54 55; do
  VITE_WS_PRIVATE_P0_FORGE_55=1 VITE_WS_PRIVATE_P0_FORGE_54=1 VITE_WS_PRIVATE_P0_FORGE_51=1 \
  VITE_WS_PRIVATE_P0_FORGE_52=1 VITE_WS_PRIVATE_P0_SEALED_CELLS=1 VITE_WS_PRIVATE_FORGE_COLD_COHORT=1 \
  node "$S/build.mjs" "$v" "$C03" "$C" "$REC" "$W/web$v"
done
node "$S/gates.mjs" "$C03" "$W/clean" "$W/web53" "$W/web54" "$W/web55" "$W/webclean" > "$W/gates.json"
for v in 55 53 54; do
  node "$S/web.mjs" "$v" "$C" "$W/clean" "$W/web$v" "$W/seed.json" > "$W/web-$v.json"
done
for v in original off 55; do
  case "$v" in
    original) target="$W/clean" ;;
    off) target="$W/webclean" ;;
    55) target="$W/web55" ;;
  esac
  node "$S/../54-r8/web.mjs" "$C" "$W/clean" "$target" "$W/seed.json" > "$W/walk-$v.json"
done
run_case(){
  node "$S/native.mjs" "$1" "$C03" "$2" "$W/clean" "$REC" "$W/seed.json" "$W/run-$3" > "$W/$3.json"
}
run_case 55-round-c03 "$C" native-55
run_case 53-c03 "$C" native-53
run_case 54-c03 "$C" native-54
run_case clean-c03 "$R8" native-clean
# Preserve the original queued-input failure. The reviewer checks its cause.
code=0
run_case 55 "$C" native-raw55 || code=$?
test "$code" = 1
node "$S/cause.mjs" "$C03" "$C" "$W/clean" "$REC" "$W/seed.json" "$W/guard-check" "$W/native-raw55.json" > "$W/cause.json"
node "$S/field.mjs" 55 "$C03" "$C" "$W/clean" "$REC" "$W/seed.json" "$W/field55" > "$W/slope-55.json"
node "$S/field.mjs" clean "$C03" "$R8" "$W/clean" "$REC" "$W/seed.json" "$W/field-clean" > "$W/slope-clean.json"
node "$S/index.mjs" "$C03" "$C" "$W/clean" "$REC" "$W/seed.json" "$W/index-check" "$W/native-55.json" > "$W/index.json"
for v in 55 54 53; do
  node "$S/reads.mjs" "$v" "$C03" "$C" "$W/clean" "$REC" "$W/seed.json" "$W/read-$v" > "$W/reads-$v.json"
done
node "$S/safety.mjs" "$C" "$W/host-main" gates queries motion retire lift coarse visits > "$W/safety-main.json"
for v in dock faults route; do
  node "$S/safety.mjs" "$C" "$W/host-$v" "$v" > "$W/safety-$v.json"
done
node "$S/review.mjs" "$W"
