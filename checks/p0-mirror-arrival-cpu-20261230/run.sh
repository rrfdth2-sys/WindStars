set -eu
umask 077
: "${MOBILE:?}" "${WORK:?}" "${LAYOUT:?}"
case "$LAYOUT" in
 wide|check) ;;
 *) exit 2 ;;
esac
d="$WORK/$LAYOUT"
test -f "$d/short.mjs"
test ! -e "$d/raw.json"
mkdir "$d/attempt"
cd "$MOBILE/coach"
date -u '+%FT%TZ' >"$d/start"
cat /proc/loadavg >"$d/load"
status=0
nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$d" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s 135s node --v8-pool-size=1 "$d/short.mjs" "$d" >"$d/run.log" 2>&1 || status=$?
printf '%s\n' "$status" >"$d/exit"
date -u '+%FT%TZ' >"$d/end"
cat /proc/loadavg >>"$d/load"
tail -12 "$d/run.log" |cut -c1-235
exit "$status"
