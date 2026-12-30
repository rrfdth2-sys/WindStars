set -eu
umask 077
# Authorized, absolute paths only. WORK must be new and outside the source tree.
: "${MOBILE:?}" "${WORK:?}" "${CPU_CHECK:?}" "${PROFILE_CHECKS:?}" "${PRIOR_CHECKS:?}" "${ROOT_CHECKS:?}" "${ROOT_SAMPLE:?}" "${TILE_CHECKS:?}"
here=$(cd "$(dirname "$0")" && pwd)
case "$WORK" in /*) ;; *) exit 2 ;; esac
test ! -e "$WORK"
export WORK MOBILE
root="$MOBILE/coach"
python3 -I -B "$here/prepare.py" "$MOBILE" "$CPU_CHECK" "$PROFILE_CHECKS" "$PRIOR_CHECKS" "$ROOT_CHECKS" "$ROOT_SAMPLE" "$WORK"
python3 -I -B "$here/patch.py" "$root" "$WORK"
nice -n 12 taskset -c 1,2 node --v8-pool-size=1 "$PRIOR_CHECKS/types.mjs" "$root" "$WORK"
trial15(){
  (cd "$root" && nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$WORK" GOMAXPROCS=1 UV_THREADPOOL_SIZE=2 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s 80s node --v8-pool-size=1 "$WORK/$1.mjs" "$WORK" "$2")
}
python3 -I -B "$here/guard.py" "$WORK"
trial15 checks ""
python3 -I -B "$here/assemble.py" "$root" "$WORK" "$CPU_CHECK" "$TILE_CHECKS"
bash "$here/batch.sh"
nice -n 12 taskset -c 1,2 node --v8-pool-size=1 "$here/gates.mjs" "$WORK"
python3 -I -B "$here/negative.py" "$WORK"
mkdir "$WORK/negative.attempt"
trial15 negative B
python3 -I -B "$here/reduce.py" "$WORK" "$WORK/results" "$PRIOR_CHECKS"
