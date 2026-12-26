#!/usr/bin/env bash
# Fresh, disposable output. No network, player profile, APK or installation.
set -euo pipefail
umask 077
S=$(cd "$(dirname "$0")" && pwd)
if (( $# == 0 )); then
  exec node "$S/verify.mjs"
fi
if (( $# != 5 && $# != 7 )); then
  echo 'bash replay.sh R8 C03 RECOVERY CHROMIUM PRIVATE_WORK_PARENT [M02_48_DIR PREPARED_COACH]' >&2
  exit 2
fi
R8=$(realpath -e "$1")
C03=$(realpath -e "$2")
REC=$(realpath -e "$3")
CHROMIUM_BIN=$(realpath -e "$4")
parent=$(realpath -e "$5")
test -d "$parent"
test -x "$CHROMIUM_BIN"
inputs=("$R8" "$C03" "$REC" "$S")
if (( $# == 7 )); then
  M=$(realpath -e "$6")
  coach=$(realpath -e "$7")
  inputs+=("$M" "$coach")
fi
for prefix in "${inputs[@]}"; do
  case "$parent/" in "$prefix/"*) echo 'Select a separate work directory.' >&2;exit 2;; esac
done
W=$(mktemp -d "$parent/p0-56.XXXXXXXX")
echo "Private directory $W" >&2
export GOMAXPROCS=2 CHROMIUM_BIN
export NODE_OPTIONS=--max-old-space-size=640
node "$S/prepare.mjs" "$R8" "$W/stage" > "$W/source.json"
node "$S/prepare.mjs" "$R8" "$W/recheck" > "$W/repeat.json"
cmp "$W/source.json" "$W/repeat.json"
U="$W/stage/candidate"
node "$S/types.mjs" "$U" "$W/source.json" > "$W/types.json"
node "$S/../54-r8/tiles.mjs" "$U" > "$W/tiles.json"
node "$S/build.mjs" seed "$C03" "$U" "$REC" "$W/seed.json"
WEB="$REC/c03-composite-r8-on"
if [[ ! -e "$WEB" ]]; then
  WEB="$W/clean"
  node "$S/build.mjs" clean "$C03" "$R8" "$REC" "$WEB"
fi
export NODE_OPTIONS=--max-old-space-size=512
for job in 56-short 55-short 56-block 55-block 56-audit 55-audit 56-raw; do
  label="${job#*-}-${job%%-*}"
  node "$S/native.mjs" "$job" "$C03" "$U" "$WEB" "$REC" "$W/seed.json" "$W/run-$label" > "$W/$label.json"
done
node "$S/field.mjs" 56 "$C03" "$U" "$WEB" "$REC" "$W/seed.json" "$W/field" > "$W/slope-56.json"
node "$S/safety.mjs" "$U" "$W/host-main" gates queries motion retire lift coarse visits > "$W/safety-main.json"
for v in proof faults dock; do
  node "$S/safety.mjs" "$U" "$W/host-$v" "$v" > "$W/safety-$v.json"
done
node "$S/roles.mjs" "$U" "$W/host-roles" > "$W/roles.json"
for v in 55 56; do
  node "$S/reads.mjs" "$v" "$C03" "$U" "$WEB" "$REC" "$W/seed.json" "$W/probes-$v" > "$W/reads-$v.json"
done
export NODE_OPTIONS=--max-old-space-size=640
for v in 55 56; do
  node "$S/ties.mjs" "$v" "$C03" "$U" "$WEB" "$REC" "$W/seed.json" "$W/audit-$v.json" "$W/private-pair" > "$W/ties-$v.json"
done
export NODE_OPTIONS=--max-old-space-size=768
for v in clean 55 56; do
  VITE_WS_PRIVATE_P0_FORGE_56=1 VITE_WS_PRIVATE_P0_FORGE_55=1 VITE_WS_PRIVATE_FORGE_COLD_COHORT=1 \
   node "$S/build.mjs" "$v" "$C03" "$U" "$REC" "$W/web$v"
done
node "$S/gates.mjs" "$C03" "$WEB" "$W/web55" "$W/web56" "$W/webclean" > "$W/gates.json"
for id in 55a 56a 56b 55b; do
  mode=${id:0:2}
  node "$S/web.mjs" "$mode" "$U" "$WEB" "$W/web$mode" "$W/seed.json" "$W/browser-$id" > "$W/web-$id.json"
done
node "$S/../54-r8/web.mjs" "$U" "$WEB" "$W/webclean" "$W/seed.json" > "$W/walk-off.json"
if (( $# == 7 )); then
  node "$S/bridge.mjs" "$M" "$coach" > "$W/bridge.json"
fi
node "$S/review.mjs" "$W"
