#!/usr/bin/env bash
# Execute only in a private copy of the verified R8 source with this overlay.
# The destination must be new. No downloads, browser, package build or signing.
set -euo pipefail
test "$#" -eq 3 || { printf '%s\n' 'Usage: bash tools/m04-d/replay.sh RECOVERY M02_DATA NEW_PRIVATE_DIRECTORY'; exit 2; }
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
node node_modules/typescript/bin/tsc --noEmit
M04D_AUDIT="$out/compile.json" node tests/m04-d/compile.mjs
M04D_AUDIT="$out/negative.json" node tests/m04-d/session.mjs
M04D_AUDIT="$out/geometry.json" node tests/m04-d/geometry.mjs
node tools/m04-d/export.mjs "$out/enamel.json" > "$out/art.log"
blender --background --factory-startup -t 1 --python-exit-code 3 --python tools/m04-d/editable.py \
  -- "$out/enamel.json" "$out/swallow-pass.blend" >> "$out/art.log"
node tools/m04-d/build.mjs "$M04D_RECOVERY" "$out/base"
WS_M04_D=0 node tools/m04-d/build.mjs "$M04D_RECOVERY" "$out/off"
WS_M04_D=1 M04D_CHECK_TYPES=1 node tools/m04-d/build.mjs "$M04D_RECOVERY" "$out/on"
M04D_AUDIT="$out/build.json" node tests/m04-d/build.mjs "$out/base" "$out/off" "$out/on"
M04D_AUDIT="$out/canonical-off.json" node tests/m04-d/trail.mjs off
M04D_AUDIT="$out/canonical-on.json" M04D_COMPARE="$out/canonical-off.json" node tests/m04-d/trail.mjs on
M04D_AUDIT="$out/quick-visual.json" M04D_COMPARE="$out/canonical-on.json" node tests/m04-d/trail.mjs visual --quick
node tests/m04-d/receipt.mjs "$out" "$out/swallow-pass.receipt.json"
