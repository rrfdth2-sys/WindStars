#!/usr/bin/env bash
# One bounded local trial. No polling for a lock, no other profiles.
set -eu
umask 077
site="$(realpath "$1")"
bin="$(realpath "$2")"
cd "$3"
test ! -e tried && test ! -e entry && test ! -e trial.log
test -f compare.mjs && test -f observer.js
test "$(sha256sum "$bin" |cut -d' ' -f1)" = 78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121
date -u +%FT%TZ > tried
avail="$(df -Pk .|awk 'END {print $4}')"
if test "$avail" -lt 1048576;then echo 75 > trial.exit;exit 75;fi
set +e
flock -n -E 73 -o /tmp/windstars-render-serial.lock bash -c '
  if ps -eo stat=,comm= |grep -Eq "^[^Z[:space:]]+ +([Cc]hrom(e|ium)|[Ff]irefox|[Bb]lender|[Xx]vfb)$"; then exit 74;fi
  exec timeout --signal=TERM --kill-after=10s 285s nice -n 10 ionice -c3 node compare.mjs "$1" "$2" entry
' meadow "$site" "$bin" >trial.log 2>&1
code="$?"
echo "$code" >trial.exit
date -u +%FT%TZ >>tried
tail -10 trial.log|cut -c1-154
exit "$code"
