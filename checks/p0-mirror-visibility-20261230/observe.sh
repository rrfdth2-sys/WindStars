set -eu
umask 077
test "$#" -eq 3
src=$1
d=$2
route=$3
cd "$src"
test ! -e "$d/samples.json"
nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$d" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s 160s node --v8-pool-size=1 "$d/observe.mjs" "$d" "$route" >"$d/run.log" 2>&1 || { tail -17 "$d/run.log"|cut -c1-240;exit 1; }
tail -5 "$d/run.log"
