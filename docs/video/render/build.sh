#!/usr/bin/env bash
# Render the SiamEZ freelancer how-to videos. Needs node + Playwright (Chromium), python3 + numpy, ffmpeg.
# Usage: [VO=1] docs/video/render/build.sh [workdir]   -> MP4s + SRTs in docs/video/out/
#   VO=1 adds the Google Cloud Text-to-Speech voiceover (API key as a network secret for
#   texttospeech.googleapis.com, header X-Goog-Api-Key, or in GOOGLE_TTS_API_KEY). With VO the
#   main videos stretch scenes to fit the narration and the subtitles follow the voice.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="$HERE/../out"; WORK="${1:-$HERE/.work}"; VO="${VO:-0}"
mkdir -p "$OUT" "$WORK"
for lang in th en; do
  for mode in main cut; do
    f="$WORK/${mode}_$lang"; mkdir -p "$f/audio"
    if [ "$VO" = 1 ] && [ "$mode" = main ]; then
      node "$HERE/render.mjs" "$lang" main "$f/plan" 30 1 0 >/dev/null      # base metadata only
      python3 "$HERE/tts.py" "$f/plan/meta.json" "$f/audio/vo.wav" "$lang" main
      rm -f "$f"/f*.jpg
      VO_TIMING="$f/audio/vo.timing.json" node "$HERE/render.mjs" "$lang" main "$f" 30 4
    elif ! ls "$f"/f00000.jpg >/dev/null 2>&1; then
      node "$HERE/render.mjs" "$lang" "$mode" "$f" 30 4
    fi
    [ "$VO" = 1 ] && [ "$mode" = cut ] && python3 "$HERE/tts.py" "$f/meta.json" "$f/audio/vo.wav" "$lang" cut
    python3 "$HERE/audio.py" "$f/meta.json" "$f/audio" "$mode"
    name=$([ "$mode" = main ] && echo "siamez-freelancer-howto-$lang" || echo "siamez-freelancer-15s-$lang")
    if [ "$VO" = 1 ]; then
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
  python3 "$HERE/srt.py" "$WORK/main_$lang/meta.json" "$OUT" "$lang"
done
cp "$WORK/main_th/audio/music.wav" "$OUT/stem-music-bed.wav"; cp "$WORK/main_th/audio/sfx.wav" "$OUT/stem-sfx.wav"
[ "$VO" = 1 ] && for l in th en; do cp "$WORK/main_$l/audio/vo.wav" "$OUT/stem-voiceover-$l.wav"; done
exit 0
