#!/usr/bin/env bash
# Render the SiamEZ freelancer how-to videos. Needs node + Playwright (Chromium), python3 + numpy, ffmpeg.
# Usage: docs/video/render/build.sh [workdir]   -> MP4s + SRTs in docs/video/out/
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="$HERE/../out"; WORK="${1:-$HERE/.work}"
mkdir -p "$OUT" "$WORK"
for lang in th en; do
  for mode in main cut; do
    f="$WORK/${mode}_$lang"
    [ -f "$f/meta.json" ] && [ "$(ls "$f" | grep -c '^f')" -gt 0 ] || node "$HERE/render.mjs" "$lang" "$mode" "$f" 30 4
    python3 "$HERE/audio.py" "$f/meta.json" "$f/audio" "$mode"
    name=$([ "$mode" = main ] && echo "siamez-freelancer-howto-$lang" || echo "siamez-freelancer-15s-$lang")
    ffmpeg -v error -y -framerate 30 -i "$f/f%05d.jpg" -i "$f/audio/mix.wav" \
      -af "loudnorm=I=-16:TP=-1.5:LRA=11" -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -profile:v high \
      -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest "$OUT/$name.mp4"
    echo "wrote $OUT/$name.mp4"
  done
done
python3 "$HERE/srt.py" "$WORK/main_th/meta.json" "$OUT"
cp "$WORK/main_th/audio/music.wav" "$OUT/stem-music-bed.wav"; cp "$WORK/main_th/audio/sfx.wav" "$OUT/stem-sfx.wav"
