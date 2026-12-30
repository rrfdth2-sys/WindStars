set -eu
umask 077
here=$(cd "$(dirname "$0")" && pwd)
src=$1
work=$2
for pair in original-1 raw-1 gzip-1 br-1 br-2 gzip-2 raw-2 original-2;do
 test ! -f "$work/$pair.json" || continue
 bash "$here/run.sh" "$src" "$work" measure "${pair%-*}" "${pair#*-}"
done
