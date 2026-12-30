set -eu
umask 077
test "$#" -eq 2
root=$1
work=$2
cd "$root"
for arm in A1 B A2; do
 d="$work/$arm"
 test -f "$d/driver.mjs"
 test ! -e "$d/raw.json"
 mkdir "$d/attempt"
 date -u '+%FT%TZ' >"$d/start"
 cat /proc/loadavg >"$d/load"
 grep MemAvailable /proc/meminfo >"$d/available"
 echo "start $arm"
 status=0
 nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$d" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s 140s node --v8-pool-size=1 "$d/driver.mjs" "$d" >"$d/run.log" 2>&1 || status=$?
 printf '%s\n' "$status" >"$d/exit"
 date -u '+%FT%TZ' >"$d/end"
 cat /proc/loadavg >>"$d/load"
 grep MemAvailable /proc/meminfo >>"$d/available"
 tail -14 "$d/run.log" | cut -c1-202
 if [ "$status" -ne 0 ]; then exit "$status"; fi
 echo "OK $arm"
done
