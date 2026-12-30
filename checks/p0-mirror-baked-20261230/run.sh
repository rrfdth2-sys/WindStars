set -eu
umask 077
test "$#" -ge 3
src=$1
d=$2
name=$3
shift 3
case "$name" in layout|bake|check|measure|state) ;; *) exit 2 ;; esac
cd "$src"
nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$d" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=8s 120s node --v8-pool-size=1 "$d/$name.mjs" "$d" "$@"
