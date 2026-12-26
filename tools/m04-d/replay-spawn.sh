#!/usr/bin/env bash
# Execute only in a private copy of the verified R8 source with this overlay.
# The destination must be new. No downloads, browser, package build or signing.
set -euo pipefail
test "$#" -eq 3 || { printf '%s\n' 'Usage: bash tools/m04-d/replay-spawn.sh RECOVERY M02_DATA NEW_PRIVATE_DIRECTORY'; exit 2; }
export M04D_RECOVERY="$(realpath "$1")"
export M04D_ATLAS="$(realpath "$2")"
out="$(realpath -m "$3")"
test -f "$M04D_RECOVERY/c03-composite-r8-on.receipt.json"
test -f "$M04D_ATLAS/surface.json"
test ! -e "$out"
case "$out/" in "$PWD/"*|"$M04D_RECOVERY/"*) printf '%s\n' 'Choose an output outside the source and donor.'; exit 2;; esac
umask 077
mkdir "$out"
export TMPDIR="$out"
export BLENDER_USER_CONFIG="$out/blender-config"
export GOMAXPROCS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1
unset WS_M04_D WS_M04_D_RIDGE WS_M04_D_DISCOVERY WS_M04_D_VISUAL WS_M04_D_QA
M04D_AUDIT="$out/negative26.json" node tests/m04-d/session.mjs
M04D_AUDIT="$out/optics-after.json" node tests/m04-d/optics.mjs
WS_M04_D=1 WS_M04_D_RIDGE=1 M04D_CHECK_TYPES=1 node tools/m04-d/build.mjs "$M04D_RECOVERY" "$out/s26-on"
node tools/m04-d/build.mjs "$M04D_RECOVERY" "$out/s26-base"
WS_M04_D=0 node tools/m04-d/build.mjs "$M04D_RECOVERY" "$out/s26-off"
M04D_AUDIT="$out/s26-build.json" node tests/m04-d/build.mjs "$out/s26-base" "$out/s26-off" "$out/s26-on"
M04D_AUDIT="$out/spawn-off.json" node tests/m04-d/from-spawn.mjs off
M04D_AUDIT="$out/spawn-on.json" M04D_COMPARE="$out/spawn-off.json" node tests/m04-d/from-spawn.mjs on
node tests/m04-d/spawn-receipt.mjs "$out" "$out/spawn-roundtrip.receipt.json"
