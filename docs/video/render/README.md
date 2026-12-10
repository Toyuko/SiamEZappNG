# SiamEZ freelancer how-to video: renderer

This folder builds the videos described in `../freelancer-howto-video.html` (script, storyboard and captions).
They are animated mock-ups of the app's screens (simulated demo with sample data), not screen recordings.

| File | What it does |
|---|---|
| `scenes.js` | Deterministic scene engine: `renderAt(t)` draws the 1080×1920 frame for time `t`. Scene timings, captions, subtitle cues, taps and camera zooms live in the `SC` array; the 15 s cut is the `CUT` table. |
| `render.html` | Frame page: loads Prompt / IBM Plex Sans Thai from Google Fonts and `scenes.js`. `?lang=th\|en&mode=main\|cut`. |
| `render.mjs` | Playwright: captures every frame as JPEG with 4 parallel pages (`node render.mjs th main <dir> 30 4`). |
| `audio.py` | Original synthesised 110 BPM music bed and SFX, timed from the frame metadata, plus the app's `ez_trumpet.wav` and `ez_notification.wav`. |
| `srt.py` | Writes `subtitles-th.srt` / `subtitles-en.srt`. |
| `build.sh` | Builds all four MP4s, the SRTs and the audio stems into `../out/` (git-ignored). |

Run: `docs/video/render/build.sh` (needs node with Playwright + Chromium, python3 + numpy, ffmpeg).

## Outputs

- `siamez-freelancer-howto-th.mp4`: 1:25, Thai UI and captions, English subtitles burned in
- `siamez-freelancer-howto-en.mp4`: 1:25, English UI and captions, Thai subtitles burned in
- `siamez-freelancer-15s-th.mp4` / `-en.mp4`: 15 s recruitment cut for TikTok, Reels and Shorts (captions only, no subtitles)
- `subtitles-th.srt`, `subtitles-en.srt`, `stem-music-bed.wav`, `stem-sfx.wav`

## Adding the voiceover

The videos ship with music and sound effects only. Record the voiceover from the script in
`../freelancer-howto-video.html`, matching the subtitle timings in the .srt files, as one 85-second WAV.
Then mix it in, with the music ducking under the voice:

```bash
ffmpeg -i siamez-freelancer-howto-th.mp4 -i vo-th.wav -filter_complex "[1:a]asplit=2[vo1][vo2];[0:a]volume=0.8[bed];[bed][vo1]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=300[duck];[duck][vo2]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k siamez-freelancer-howto-th-vo.mp4
```
