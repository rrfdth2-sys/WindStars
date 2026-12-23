#!/usr/bin/env bash
# Input from WALL_JUMP=1 FILM=1. One gameplay frame per two fixed steps.
# Keep the original canvas, touch UI, resolution, speed and frame order.
set -euo pipefail
cd "${1:-v03-shots/r22/jump}"
take=(wall[0-9][0-9][0-9].jpg)
test "${#take[@]}" -eq 144
for ((i=1; i<=144; i++)); do
  printf -v path 'wall%03d.jpg' "$i"
  test -s "$path"
done
echo "Different screenshots $(sha256sum "${take[@]}" | cut -c1-64 | sort -u | wc -l)"
name=WindStars-Wall-Jump-R22.1.mp4
ffmpeg -loglevel error -y -threads 1 -filter_threads 1 -framerate 30 \
  -start_number 1 -i 'wall%03d.jpg' -an -c:v libx264 -pix_fmt yuv420p \
  -threads 2 -preset veryfast -crf 16 -movflags +faststart "$name"
ffprobe -v error -count_frames -select_streams v:0 -show_entries \
  stream=codec_name,width,height,r_frame_rate,duration,nb_read_frames "$name"
