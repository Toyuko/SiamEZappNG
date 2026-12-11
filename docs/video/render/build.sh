#!/usr/bin/env bash
# Render the SiamEZ freelancer how-to videos. Needs node + Playwright (Chromium), python3 + numpy, ffmpeg.
# Usage: [VO=1] docs/video/render/build.sh [workdir]   (VO=1 adds the Google TTS voiceover)   -> MP4s + SRTs in docs/video/out/
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="$HERE/../out"; WORK="${1:-$HERE/.work}"
mkdir -p "$OUT" "$WORK"
for lang in th en; do
  for mode in main cut; do
    f="$WORK/${mode}_$lang"
    [ -f "$f/meta.json" ] && [ "$(ls "$f" | grep -c '^f')" -gt 0 ] || node "$HERE/render.mjs" "$lang" "$mode" "$f" 30 4
    python3 "$HERE/audio.py" "$f/meta.json" "$f/audio" "$mode"
    name=$([ "$mode" = main ] && echo "siamez-freelancer-howto-$lang" || echo "siamez-freelancer-15s-$lang")
    if [ "${VO:-0}" = 1 ]; then
      # Voiceover via Google Cloud Text-to-Speech; the music ducks under the voice.
      python3 "$HERE/tts.py" "$f/meta.json" "$f/audio/vo.wav" "$lang" "$mode"
      AUD=(-i "$f/audio/mix.wav" -i "$f/audio/vo.wav")
      AF='[2:a]asplit=2[v1][v2];[1:a]volume=0.85[bed];[bed][v1]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[duck];[duck][v2]amix=inputs=2:normalize=0:weights=1 1.6,loudnorm=I=-14:TP=-1.5:LRA=11[a]'
    else
      AUD=(-i "$f/audio/mix.wav"); AF='[1:a]loudnorm=I=-16:TP=-1.5:LRA=11[a]'
    fi
    ffmpeg -v error -y -framerate 30 -i "$f/f%05d.jpg" "${AUD[@]}" -filter_complex "$AF" -map 0:v -map "[a]" \
      -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -profile:v high \
      -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest "$OUT/$name.mp4"
    echo "wrote $OUT/$name.mp4"
  done
done
python3 "$HERE/srt.py" "$WORK/main_th/meta.json" "$OUT"
cp "$WORK/main_th/audio/music.wav" "$OUT/stem-music-bed.wav"; cp "$WORK/main_th/audio/sfx.wav" "$OUT/stem-sfx.wav"
