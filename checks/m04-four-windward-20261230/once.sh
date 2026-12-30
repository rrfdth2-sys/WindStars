#!/usr/bin/env bash
# Replay recipe only. An attempt writes a fresh temporary profile below OUT.
set -eu
umask 077
XD="$(cd "$(dirname "$0")" && pwd)"
XS="$(realpath "$1")"
CHROME="$(realpath "$2")"
XW="$(realpath "$3")"
test -d "$XW"
node --check "$XD/visit.mjs";test ! -e "$XW/web";test ! -e "$XW/web.exit";test ! -e "$XW/web.log";test "$(sha256sum "$CHROME" | cut -d' ' -f1)" = 78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121
cd "$XD";set +e
flock -n -E 73 -o /tmp/windstars-render-serial.lock bash -c '
 if ps -eo stat=,comm= | grep -Eq "^[^Z[:space:]]+ +([Cc]hrom(e|ium)|[Ff]irefox|[Bb]lender|[Xx]vfb)$";then exit 74;fi
 exec timeout --signal=TERM --kill-after=10s 465s nice -n 10 ionice -c3 node "$1" "$2" "$3" "$4"
' four-windward-gate "$XD/visit.mjs" "$XS" "$CHROME" "$XW/web" >"$XW/web.log" 2>&1
code=$?;printf '%s\n' "$code" >"$XW/web.exit";tail -10 "$XW/web.log"|cut -c1-230;echo "web exit $code";exit "$code"
