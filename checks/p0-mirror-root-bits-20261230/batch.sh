set -eu
umask 077
: "${WORK:?}" "${MOBILE:?}" "${EVIDENCE:?}"
cd "$MOBILE/coach"
field14(){
 nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$WORK" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s 195s node --v8-pool-size=1 "$@"
}
for arm in A1 B1 B2 A2;do
 test ! -e "$WORK/$arm.attempt"
 test ! -e "$WORK/$arm.json"
done
for arm in A1 B1 B2 A2;do
 mkdir "$WORK/$arm.attempt"
 rc=0
 date -u +%FT%TZ > "$WORK/$arm.start"
 cat /proc/loadavg > "$WORK/$arm.load"
 field14 --trace-gc-nvp "$WORK/time.mjs" "$WORK" "$arm" > "$WORK/$arm.log" 2>&1 || rc=$?
 cat /proc/loadavg >> "$WORK/$arm.load"
 date -u +%FT%TZ > "$WORK/$arm.end"
 printf '%s\n' "$rc" > "$WORK/$arm.exit"
 grep -v ' gc=' "$WORK/$arm.log"|tail -13|cut -c1-230
 test "$rc" = 0||exit "$rc"
done
