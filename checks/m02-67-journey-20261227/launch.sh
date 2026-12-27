set -eu
umask 077
test ! -e "$SESSION"
python3 -B "$E/native67.py" "$D65" "$OLD" "$F66" "$CC" "$SESSION"
node --check "$SESSION/yard.mjs"
printf '%s\n' "$UNTIL" > "$SESSION/window.utc"
cd "$CC/coach"
nice -n 14 node "$SESSION/yard.mjs" "$CC/coach" "$CC/runner/web" "$IN/field-habitat-v1/districts.json" "$IN/flora.json" "$SEED"
python3 -B "$E/native67.py" "$D65" "$OLD" "$F66" "$CC" "$SESSION"
