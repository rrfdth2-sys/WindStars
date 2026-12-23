#!/usr/bin/env bash
# Inputs are untouched browser images, one frame every two simulation steps.
# Use the capture commands in README.md to populate these three directories.
set -eu
cd "${1:-v03-shots/r22}"
font=${FONT:-/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc}
test -r "$font"
for n in $(seq 1 156); do
  test -s "$(printf 'movie/wall%03d.jpg' "$n")"
  for side in oldside newside; do
    test -s "$(printf '%s/%03d.jpg' "$side" "$((2*n-2))")"
  done
done
title="drawtext=fontfile=$font:fontsize=24:fontcolor=0xf2f8fa:y=17"
note="drawtext=fontfile=$font:fontsize=19:fontcolor=0x91e1e0:y=20"
base="scale=960:444:flags=lanczos,setsar=1,pad=960:504:0:60:color=0x112d40"
ffmpeg -loglevel error -y -filter_complex_threads 1 \
  -framerate 30 -start_number 1 -i 'movie/wall%03d.jpg' \
  -framerate 30 -pattern_type glob -i 'oldside/*.jpg' \
  -framerate 30 -pattern_type glob -i 'newside/*.jpg' \
  -filter_complex "
   [0:v]${base},split=2[game][replay];
   [game]${title}:x=26:text='凌云壁    /    五米攀爬',${note}:x=w-tw-26:text='R22    ·    Web 触屏模拟    1×'[live];
   [1:v]setsar=1,pad=480:504:18:60:color=0x112d40,${title}:x=22:text='R21    原动作'[old];
   [2:v]setsar=1,pad=480:504:18:60:color=0x112d40,${title}:x=22:text='R22    新动作',${note}:x=w-tw-22:text='同一输入    1×'[new];
   [old][new]hstack=inputs=2[compare];
   [replay]trim=start_frame=90:end_frame=152,setpts=2*(PTS-STARTPTS),${title}:x=26:text='扣住台沿    /    撑起翻越',${note}:x=w-tw-26:text='R22    ·    慢放    0.5×'[slow];
   [live][compare][slow]concat=n=3:v=1:a=0,fps=30,format=yuv420p[out]
  " -map '[out]' -an -c:v libx264 -threads 2 -preset veryfast -crf 16 \
  -movflags +faststart WindStars-Climb-R22.mp4
ffprobe -v error -show_entries stream=width,height,duration,r_frame_rate,nb_frames WindStars-Climb-R22.mp4
