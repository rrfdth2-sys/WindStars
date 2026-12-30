#!/bin/bash
set -euo pipefail
umask 077
here="$(cd "$(dirname "$0")" && pwd)"
base="$(realpath "$1")"
out="$(realpath "$2")"
test -d "$out/variant"
cmp "$out/receipt.json" "$here/receipt.json"
cp "$here/checked.json" "$out/"
cat "$out/field.mjs" "$here/bench.mjs" > "$out/bench.mjs"
for label in A1 B A2; do
  if [ "$label" = B ]; then cd "$out/variant"; else cd "$base"; fi
  env NODE_ENV=production GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 nice -n 10 taskset -c 4,5 timeout 55s node --v8-pool-size=1 --expose-gc "$out/bench.mjs" "$out" "$label"
done
