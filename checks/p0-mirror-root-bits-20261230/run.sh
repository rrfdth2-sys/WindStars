set -eu
umask 077
# Absolute paths, matching authorized host and a new WORK directory outside the source tree.
: "${MOBILE:?}" "${WORK:?}" "${CPU_FIXTURE:?}" "${RAW_CENSUS:?}" "${BAKE_CHECKS:?}"
: "${FIVE_LAYOUT:?}" "${WINDOW_CHECKS:?}" "${A1_CAPTURE:?}"
EVIDENCE=$(cd "$(dirname "$0")" && pwd)
export WORK MOBILE EVIDENCE
case "$WORK" in /*) ;; *)exit 2;;esac
test ! -e "$WORK"
python3 -I -B "$EVIDENCE/prepare.py" "$MOBILE" "$CPU_FIXTURE" "$RAW_CENSUS" "$BAKE_CHECKS" "$FIVE_LAYOUT" "$WINDOW_CHECKS" "$A1_CAPTURE" "$WORK"
cd "$MOBILE/coach"
field14(){
 nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$WORK" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s 195s node --v8-pool-size=1 "$@"
}
for stage in bake check time;do
 python3 -I -B "$EVIDENCE/assemble.py" "$WORK" "$stage"
 if [ "$stage" != time ];then field14 "$WORK/$stage.mjs" "$WORK" "$stage";fi
done
bash "$EVIDENCE/batch.sh"
python3 -I -B "$EVIDENCE/reduce.py" "$WORK" "$WORK/results"
python3 -I -B "$EVIDENCE/size.py" "$WORK" "$RAW_CENSUS" "$BAKE_CHECKS" "$WORK/results"
