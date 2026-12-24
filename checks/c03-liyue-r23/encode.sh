#!/usr/bin/env bash
# Assemble the uncut 30 Hz simulated flight, including the live HUD.
# Run from repo root after FILM=1 OUT=... node tests/c03-field.mjs.
set -euo pipefail
dir=${1:?Pass the field flight frames directory}
out=${2:?Pass a new path ending in .mp4}
label=${3:-R23}
case "${4:-lake}" in
  lake) title="风语草原至镜月湖泊" ;;
  direct) title="俯冲入湖与水面起飞" ;;
  *) echo "Select lake or direct" >&2; exit 1 ;;
esac
[[ $label =~ ^R[0-9]+(\.[0-9]+)?$ ]]
frames=("$dir"/flight[0-9][0-9][0-9].jpg)
[[ ${#frames[@]} == 323 ]]
for i in $(seq -w 1 323); do test -s "$dir/flight$i.jpg"; done
printf 'Input frames %s, distinct images ' "${#frames[@]}"
sha256sum "${frames[@]}" | cut -c1-64 | sort -u | wc -l
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
filter="pad=iw:ih+50:0:50:color=0x081f31"
filter+=",drawtext=fontfile=$font:fontsize=17:fontcolor=0x82e2ee:text='WindStars    /    $label':x=19:y=16"
filter+=",drawtext=fontfile=$font:fontsize=20:fontcolor=0xffe7ac:text='$title':x=(w-tw)/2:y=14"
filter+=",drawtext=fontfile=$font:fontsize=15:fontcolor=0xc1d6e2:text='Web 触屏模拟    /    连续游戏画面':x=w-tw-19:y=18"
ffmpeg -v error -nostdin -n -threads 1 -framerate 30 -start_number 1 \
  -i "$dir/flight%03d.jpg" -filter_threads 1 -vf "$filter" -an -c:v libx264 \
  -pix_fmt yuv420p -crf 16 -preset veryfast -threads 2 -movflags +faststart "$out"
ffmpeg -v error -nostdin -threads 1 -xerror -i "$out" -f null -
meta=$(ffprobe -v error -count_frames -select_streams v:0 \
  -show_entries stream=width,height,nb_read_frames,r_frame_rate,codec_name,duration \
  -of default=noprint_wrappers=1 "$out")
printf '%s\n' "$meta"
grep -qx 'nb_read_frames=323' <<<"$meta"
grep -qx 'r_frame_rate=30/1' <<<"$meta"
sha256sum "$out"
