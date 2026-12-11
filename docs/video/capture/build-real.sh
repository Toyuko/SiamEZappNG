#!/usr/bin/env bash
# Build the real-screen SiamEZ freelancer videos from two captures (capture.cjs th / en).
# Needs node + Playwright (Chromium), python3 + numpy + Pillow, ffmpeg, and a Google Cloud
# Text-to-Speech key (network secret for texttospeech.googleapis.com, or GOOGLE_TTS_API_KEY).
# Usage: build-real.sh <capTh> <capEn> [workdir]   -> docs/video/out/siamez-real-*.mp4 + SRTs
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; R="$HERE/../render"; OUT="$HERE/../out"
CAP_th="$1"; CAP_en="$2"; WORK="${3:-$HERE/.work}"
mkdir -p "$OUT" "$WORK"
for lang in th en; do
  cap="CAP_$lang"; cap="${!cap}"; w="$WORK/$lang"; mkdir -p "$w/audio" "$w/cut/audio"
  python3 "$HERE/plan.py" "$cap" "$lang" "$w/plan0.json"                         # first plan
  python3 "$R/tts.py" "$w/plan0.json" "$w/audio/vo.wav" "$lang" main               # voice decides lengths
  python3 "$HERE/plan.py" "$cap" "$lang" "$w/plan.json" "$w/audio/vo.timing.json" # final plan
  for mode in main cut; do
    f="$w/$([ "$mode" = main ] && echo frames || echo cut)"; mkdir -p "$f"; rm -f "$f"/f*.jpg
    PAGE=real.html REAL_PLAN="$w/plan.json" node "$R/render.mjs" "$lang" "$mode" "$f" 30 4
    a="$([ "$mode" = main ] && echo "$w/audio" || echo "$w/cut/audio")"
    [ "$mode" = cut ] && python3 "$R/tts.py" "$f/meta.json" "$a/vo.wav" "$lang" cut
    python3 "$R/audio.py" "$f/meta.json" "$a" "$mode"
    name=$([ "$mode" = main ] && echo "siamez-real-howto-$lang" || echo "siamez-real-15s-$lang")
    ffmpeg -v error -y -framerate 30 -i "$f/f%05d.jpg" -i "$a/mix.wav" -i "$a/vo.wav" -filter_complex \
      '[2:a]asplit=2[v1][v2];[1:a]volume=0.85[bed];[bed][v1]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[duck];[duck][v2]amix=inputs=2:normalize=0:weights=1 1.6,loudnorm=I=-14:TP=-1.5:LRA=11[a]' \
      -map 0:v -map "[a]" -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -profile:v high \
      -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest "$OUT/$name.mp4"
    echo "wrote $OUT/$name.mp4"
  done
  python3 "$R/srt.py" "$w/frames/meta.json" "$WORK" "$lang"
  for s in "$WORK"/siamez-freelancer-howto-$lang.*.srt; do mv "$s" "$OUT/$(basename "$s" | sed 's/freelancer-howto/real-howto/')"; done
done
