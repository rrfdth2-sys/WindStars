#!/bin/bash
set -euo pipefail
umask 077
here="$(cd "$(dirname "$0")" && pwd)"
base="$(realpath "$1")"
out="$(realpath "$2")"
cmp "$out/receipt.json" "$here/receipt.json"
cmp "$out/checked.json" "$here/checked.json"
cat "$out/field.mjs" "$here/proof.mjs" > "$out/proof.mjs"
for label in A B; do
  if [ "$label" = B ]; then cd "$out/variant"; else cd "$base"; fi
  env NODE_ENV=production GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 nice -n 10 taskset -c 4,5 timeout 55s node --v8-pool-size=1 "$out/proof.mjs" "$out" "$label"
done
