set -eu
umask 077
test "$#" -eq 5
EV=$1
WORK=$2
CLOUD=$3
HOST=$4
PRIOR=$5
cd "$EV"
node --check native.mjs
export NODE_PATH="$CLOUD/node_modules"
for mode in early normal
do
  folder="$WORK/$mode"
  mkdir "$folder"
  if ! nice -n 14 ionice -c3 taskset -c 6,7 node --max-old-space-size=3100 --v8-pool-size=1 native.mjs "$WORK/cpu/D/stock" "$HOST" "$folder" "$mode" "$PRIOR" > "$folder/session.log" 2>&1
  then
    tail -12 "$folder/session.log"|cut -c1-192
    exit 3
  fi
  grep -E 'mark|DONE|jump|glide|climb|slash1' "$folder/session.log" |tail -18
done
