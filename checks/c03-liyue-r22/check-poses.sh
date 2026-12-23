#!/usr/bin/env bash
# Run from the game root. Every case uses the live GLB, Adventure and Rapier.
set -eu
root=${1:-v03-shots/r22}
count=0
measure() {
  local name=$1
  shift
  echo ==== "$name" "$@"
  env "$@" OUT="$root/$name" SKIN=1 LIMIT=320 node tests/c03-climb.mjs
  count=$((count+1))
}
measure straight FRAMES=48,72,99,126,157,198,228,252,258,268,284
measure sprint FAST=1
measure drop RELEASE=119
measure low H=.79
measure wall H=2.4
measure fps10 EVERY=6 ALPHA=.35
measure fps30 EVERY=2 ALPHA=.1
measure fps15 EVERY=4 ALPHA=.75
measure lateral LATERAL=1
measure short H=.49
measure chest H=1.42
measure jump JUMP=28
measure kick KICK=119
measure late JUMP=42
measure touch JUMP=28 EVERY=4 ALPHA=.54
measure stop RELEASE=195
echo PASS "$count" series
