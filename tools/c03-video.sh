#!/usr/bin/env bash
# Combine two unmodified game canvas sequences (see tests/c03-capture.mjs).
set -euo pipefail
before=${1:?baseline frame directory}
after=${2:?C03 frame directory}
out=${3:-WindStars-C03.mp4}
font=${FONT:-/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc}
for dir in "$before" "$after"; do
  for i in {0..165}; do
    [[ -s "$dir/$(printf '%04d' "$i").jpg" ]]
  done
done
draw="drawtext=fontfile=$font"
ffmpeg -nostdin -v error -y -framerate 12 -i "$before/%04d.jpg" \
  -framerate 12 -i "$after/%04d.jpg" \
  -filter_complex "[0:v][1:v]hstack=inputs=2,pad=iw:ih+114:0:66:color=0x101d30,
drawbox=x=iw/2-1:y=66:w=2:h=ih-114:color=0x101d30:t=fill,
$draw:text='S2-X    /    e01f5f6':x=24:y=18:fontsize=26:fontcolor=0xcee0f0,
$draw:text='C03    /    角色运动':x=w/2+24:y=17:fontsize=26:fontcolor=0x6bf3d5,
$draw:text='WindStars    ·    12 Hz    /    Chromium':x=w-text_w-22:y=h-35:fontsize=19:fontcolor=0x9eb9cf,
$draw:text='01    起跑、冲刺与急停':x=24:y=h-37:fontsize=22:fontcolor=white:enable='between(n,0,27)',
$draw:text='02    跳跃与落地':x=24:y=h-37:fontsize=22:fontcolor=white:enable='between(n,28,51)',
$draw:text='03    踩水、划水与减速':x=24:y=h-37:fontsize=22:fontcolor=white:enable='between(n,52,87)',
$draw:text='04    入潜、潜泳与上浮':x=24:y=h-37:fontsize=22:fontcolor=white:enable='between(n,88,129)',
$draw:text='05    展翼、俯冲、拉起与滑翔':x=24:y=h-37:fontsize=22:fontcolor=white:enable='between(n,130,165)',
pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p" -frames:v 166 -threads 2 -c:v libx264 -preset veryfast -crf 16 -movflags +faststart "$out"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,nb_frames,duration "$out"
