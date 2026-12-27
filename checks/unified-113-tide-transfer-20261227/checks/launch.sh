set -eu
umask 077
p="$T/private/$1"
python3 -B "$T/checks/prepare.py" "$C" "$OLD" "$REF" "$p" "$2"
node --check "$p/yard.mjs"
cd "$C/coach"
nice -n 10 node "$p/yard.mjs" "$C/coach" "$C/runner/web" "$INPUTS/field-habitat-v1/districts.json" "$INPUTS/flora.json" "$SEED"
python3 -B "$T/checks/prepare.py" "$C" "$OLD" "$REF" "$p" "$2"
