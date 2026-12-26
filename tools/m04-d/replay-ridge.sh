#!/usr/bin/env bash
# Execute only in a private copy of the verified R8 source with this overlay.
# The destination must be new. No downloads, browser, package build or signing.
set -euo pipefail
test "$#" -eq 3 || { printf '%s\n' 'Usage: bash tools/m04-d/replay-ridge.sh RECOVERY M02_DATA NEW_PRIVATE_DIRECTORY'; exit 2; }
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
M04D_AUDIT="$out/ridge-compile.json" node tests/m04-d/compile-ridge.mjs
M04D_AUDIT="$out/guard-final.json" node tests/m04-d/return-guards.mjs
M04D_AUDIT="$out/ridge-geometry.json" node tests/m04-d/geometry.mjs --ridge
node tools/m04-d/export-ridge.mjs "$out/ridge-loom.json" > "$out/ridge-art.log"
blender --background --factory-startup -t 1 --python-exit-code 3 --python tools/m04-d/editable.py \
  -- "$out/ridge-loom.json" "$out/ridge-dye.blend" >> "$out/ridge-art.log"
node tools/m04-d/build.mjs "$M04D_RECOVERY" "$out/base"
WS_M04_D=0 node tools/m04-d/build.mjs "$M04D_RECOVERY" "$out/off"
WS_M04_D=1 WS_M04_D_RIDGE=1 M04D_CHECK_TYPES=1 node tools/m04-d/build.mjs "$M04D_RECOVERY" "$out/ridge-entry"
M04D_AUDIT="$out/ridge-build.json" node tests/m04-d/build.mjs "$out/base" "$out/off" "$out/ridge-entry"
M04D_AUDIT="$out/ridge-full-off.json" node tests/m04-d/ridge.mjs off
M04D_AUDIT="$out/ridge-full-on.json" M04D_COMPARE="$out/ridge-full-off.json" node tests/m04-d/ridge.mjs on
node tests/m04-d/ridge-receipt.mjs "$out" "$out/ridge-dye.receipt.json"
