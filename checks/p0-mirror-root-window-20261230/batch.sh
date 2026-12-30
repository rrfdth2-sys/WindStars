set -eu
umask 077
: "${MOBILE:?}" "${WORK:?}"
here="$(cd "$(dirname "$0")" && pwd)"
cd "$MOBILE/coach"
test -e "$WORK/engine.mjs"
for arm in A1 B A2;do
 test ! -e "$WORK/$arm.raw.json"
 test ! -e "$WORK/$arm.observed.json"
 test ! -e "$WORK/$arm.attempt"
done
for arm in A1 B A2;do
 mkdir "$WORK/$arm.attempt"
 python3 -I -B "$here/resident.py" "$WORK" > "$WORK/$arm.pre"
 head -c 180 "$WORK/$arm.pre"
 date -u +%FT%TZ > "$WORK/$arm.start"
 cat /proc/loadavg > "$WORK/$arm.load"
 rc=0
 nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$WORK" GOMAXPROCS=1 UV_THREADPOOL_SIZE=2 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s 160s node --v8-pool-size=1 "$WORK/engine.mjs" "$WORK" "$arm" > "$WORK/$arm.log" 2>&1 || rc=$?
 date -u +%FT%TZ > "$WORK/$arm.end"
 cat /proc/loadavg >> "$WORK/$arm.load"
 printf '%s\n' "$rc" > "$WORK/$arm.exit"
 python3 -I -B "$here/resident.py" "$WORK" > "$WORK/$arm.post"
 echo "$arm exit=$rc"
 tail -10 "$WORK/$arm.log" |cut -c1-200
 test "$rc" = 0 || exit "$rc"
done
