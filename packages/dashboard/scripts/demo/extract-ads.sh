#!/usr/bin/env bash
# Cuts each sponsor spot and a poster image. Needs ffmpeg and jq.
# Usage: scripts/demo/extract-ads.sh /path/owasso-full.mp4 /path/out-dir
set -euo pipefail
SRC="$1"; OUT="${2:-./out}"; mkdir -p "$OUT/ads"
CFG="$(dirname "$0")/../../app/game/demo/demo.config.json"
jq -c '.ads[]' "$CFG" | while read -r a; do
  id=$(jq -r .id <<<"$a"); s=$(jq -r '.spot.source.primary[0]' <<<"$a"); e=$(jq -r '.spot.source.primary[1]' <<<"$a")
  ffmpeg -y -ss "$s" -i "$SRC" -t $((e-s)) -vf "scale=-2:720,fps=30" -c:v libx264 -crf 24 -c:a aac -movflags +faststart "$OUT/ads/$id.mp4"
  ffmpeg -y -ss 2 -i "$OUT/ads/$id.mp4" -frames:v 1 "$OUT/ads/$id.jpg"
done
