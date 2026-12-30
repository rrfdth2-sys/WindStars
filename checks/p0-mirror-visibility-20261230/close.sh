set -eu
umask 077
test "$#" -eq 3
src=$1
d=$2
tools=$3
test -f "$d/samples.json"
test ! -e "$d/detail.json"
sed '/^async function run({mod,nature,sky,scene,grass,canvas,book,handle})/,$d' "$d/observe.mjs" > "$d/close.mjs"
cat "$tools/close.mjs" >> "$d/close.mjs"
cd "$src"
node --check "$d/close.mjs"
nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$d" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=10s 140s node --v8-pool-size=1 "$d/close.mjs" "$d" >"$d/close.log" 2>&1 || { tail -16 "$d/close.log"|cut -c1-240;exit 1; }
tail -12 "$d/close.log"
