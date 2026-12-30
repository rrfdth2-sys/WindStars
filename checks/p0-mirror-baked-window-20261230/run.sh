set -eu
umask 077
# Local reproduction requires authorized originals, the pinned private host and its clean A1 census.
: "${MOBILE:?}" "${WORK:?}" "${CPU_HOST:?}" "${ORIGINAL_A1:?}" "${PREVIOUS:?}" "${REJECT_CHECKS:?}" "${TILE_CHECKS:?}"
here=$(cd "$(dirname "$0")" && pwd)
case "$WORK" in /*) ;; *)exit 2;;esac
test ! -e "$WORK/area"
python3 -B "$here/prepare.py" "$MOBILE" "$CPU_HOST/fixture" "$ORIGINAL_A1" "$PREVIOUS" "$REJECT_CHECKS" "$WORK"
root="$MOBILE/coach"
trial13(){
 (cd "$root" && nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$WORK" GOMAXPROCS=1 UV_THREADPOOL_SIZE=2 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s "$1" node --v8-pool-size=1 "$WORK/$2.mjs" "$WORK")
}
trial13 120s window
python3 -B "$here/patch.py" "$root" "$WORK"
nice -n 12 taskset -c 1,2 node --v8-pool-size=1 "$here/types.mjs" "$root" "$WORK"
python3 -B - "$here" "$WORK" <<'PY'
from pathlib import Path
import sys
here,w=map(Path,sys.argv[1:])
pre=(w/'prefix').read_text()
k='define:{__WS_PRIVATE_CREEK__:'
assert pre.count(k)==1
pre=pre.replace(k,'define:{"import.meta.env.VITE_WS_PRIVATE_K_BAKE_WINDOW":JSON.stringify("1"),"import.meta.env.VITE_WS_PRIVATE_K_BAKE_EPOCH":JSON.stringify(meta13.epoch),__WS_PRIVATE_CREEK__:')
(w/'checks.mjs').write_text(pre+'\n'+(here/'io.mjs').read_text()+'\n'+(here/'guard.mjs').read_text())
PY
node --check "$WORK/checks.mjs"
trial13 80s checks
python3 -B "$here/assemble.py" "$root" "$WORK" "$CPU_HOST/check" "$TILE_CHECKS"
MOBILE="$MOBILE" WORK="$WORK" bash "$here/batch.sh"
python3 -B "$here/negative.py" "$WORK"
test ! -e "$WORK/negative.attempt"
mkdir "$WORK/negative.attempt"
cd "$root"
nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$WORK" GOMAXPROCS=1 UV_THREADPOOL_SIZE=2 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s 80s node --v8-pool-size=1 "$WORK/negative.mjs" "$WORK" B
python3 -I -B "$here/reduce.py" "$WORK" "$WORK/results"
