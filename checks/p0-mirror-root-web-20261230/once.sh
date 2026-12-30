set -eu
umask 077
: "${MOBILE:?}" "${BIN:?}" "${PRIOR:?}" "${WORK:?}"
here=$(cd "$(dirname "$0")" && pwd)
test ! -e "$WORK/exit"
mkdir "$WORK/attempt"
mkdir -p "$WORK/home/tmp"
export HOME="$WORK/home" TMPDIR="$WORK/home/tmp" XDG_CONFIG_HOME="$WORK/home/.config" XDG_CACHE_HOME="$WORK/home/.cache" XDG_DATA_HOME="$WORK/home/.local/share"
date -u '+%FT%TZ' >"$WORK/start"
status=0
flock -n -E 73 /tmp/windstars-render-serial.lock nice -n 12 ionice -c3 timeout --kill-after=4s 35s node "$here/web.mjs" "$MOBILE" "$PRIOR" "$WORK" "$BIN" >"$WORK/driver.log" 2>&1 || status=$?
date -u '+%FT%TZ' >"$WORK/end"
printf '%s\n' "$status" >"$WORK/exit"
printf 'one attempt, exit %s\n' "$status"
tail -5 "$WORK/driver.log" | cut -c1-145
