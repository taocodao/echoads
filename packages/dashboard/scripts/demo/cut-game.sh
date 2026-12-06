#!/usr/bin/env bash
# Cuts the 20 minute game video from the full source file. Needs ffmpeg and jq.
# Usage: scripts/demo/cut-game.sh /path/owasso-full.mp4 /path/out-dir
set -euo pipefail
SRC="$1"; OUT="${2:-./out}"; mkdir -p "$OUT/tmp"
CFG="$(dirname "$0")/../../app/game/demo/demo.config.json"
i=0
jq -c '.source.segments[]' "$CFG" | while read -r s; do
  a=$(jq -r .srcStart <<<"$s"); b=$(jq -r .srcEnd <<<"$s"); d=$((b-a))
  ffmpeg -y -ss "$a" -i "$SRC" -t "$d" -vf "scale=-2:720,fps=30,fade=t=in:st=0:d=0.2,fade=t=out:st=$(echo "$d-0.2"|bc):d=0.2" \
    -af "afade=t=in:st=0:d=0.2,afade=t=out:st=$(echo "$d-0.2"|bc):d=0.2" -c:v libx264 -crf 24 -c:a aac "$OUT/tmp/seg$i.mp4"
  echo "file 'seg$i.mp4'" >> "$OUT/tmp/list.txt"; i=$((i+1))
done
ffmpeg -y -f concat -safe 0 -i "$OUT/tmp/list.txt" -c copy -movflags +faststart "$OUT/game-20min.mp4"
ffmpeg -y -ss 5 -i "$OUT/game-20min.mp4" -frames:v 1 "$OUT/game-poster.jpg"
LEN=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/game-20min.mp4")
awk -v l="$LEN" 'BEGIN{ if (l<1199.5||l>1200.5) { print "length out of range: " l; exit 1 } }'
echo "ok $LEN"
