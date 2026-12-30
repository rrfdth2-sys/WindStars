set -eu
umask 077
: "${WORK:?}" "${MOBILE:?}" "${BIN:?}" "${OVERLAY:?}"
W="$WORK/web"
test ! -e "$W/exit"
mkdir "$W/attempt"
mkdir -p "$W/home/tmp"
export HOME="$W/home" TMPDIR="$W/home/tmp" XDG_CONFIG_HOME="$W/home/.config" XDG_CACHE_HOME="$W/home/.cache" XDG_DATA_HOME="$W/home/.local/share"
test "$(sha256sum "$WORK/entry.mjs" | cut -d' ' -f1)" = "b5866575fb8a628150fe1c224fd10d27007b69b02a8eac4e6aeaf6cf662132cb"
date -u '+%FT%TZ' >"$W/start"
status=0
flock -n -E 73 /tmp/windstars-render-serial.lock nice -n 12 ionice -c3 timeout --kill-after=15s 250s node "$WORK/entry.mjs" "$MOBILE" "$BIN" "$W" "$OVERLAY" >"$W/test.log" 2>&1 || status=$?
date -u '+%FT%TZ' >"$W/end"
printf '%s\n' "$status" >"$W/exit"
printf 'one attempt, exit %s\n' "$status"
tail -14 "$W/test.log"|cut -c1-166
