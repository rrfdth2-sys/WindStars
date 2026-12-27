set -eu
umask 077
python3 -B "$E/native66.py" "$S" "$CC" "$SESSION" "$ORIGIN" "${CAST:-no}"
node --check "$SESSION/yard.mjs"
cd "$CC/coach"
nice -n 12 node "$SESSION/yard.mjs" "$CC/coach" "$CC/runner/web" "$IN/field-habitat-v1/districts.json" "$IN/flora.json" "$SEED"
python3 -B "$E/native66.py" "$S" "$CC" "$SESSION" "$ORIGIN" "${CAST:-no}"
