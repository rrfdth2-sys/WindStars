set -eu
umask 077
: "${SRC:?}" "${PRIOR:?}" "${WORK:?}"
here=$(cd "$(dirname "$0")" && pwd)
test -e "$WORK/exit"
test ! -e "$WORK/main.json"
test ! -e "$WORK/transfer.json"
node "$here/host.mjs" "$SRC" "$WORK"
for f in local.mjs broker.cjs check.js node-probe.mjs;do node --check "$WORK/$f";done
for mode in main transfer;do
 mkdir "$WORK/$mode.attempt"
 date -u '+%FT%TZ' >"$WORK/$mode.start"
 cat /proc/loadavg >"$WORK/$mode.load"
 nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$WORK/home" UV_THREADPOOL_SIZE=2 timeout --kill-after=3s 12s node --v8-pool-size=1 "$WORK/local.mjs" "$PRIOR" "$WORK" "$mode"
 cat /proc/loadavg >>"$WORK/$mode.load"
 date -u '+%FT%TZ' >"$WORK/$mode.end"
done
