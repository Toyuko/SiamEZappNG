# Real-screen freelancer video

Records the real SiamEZ app (Expo web export) in Chromium and composites the recording into the
how-to video format of `../render` (phone frame, captions, subtitles, voiceover, music, SFX).

Nothing touches the real backend or real accounts: every API call is answered by a staged mock
(`mock-api.cjs`) with sample users, jobs and payouts. The videos say "Real SiamEZ app screens ·
sample data".

## Steps

```bash
# 1. Web export pointed at a fake API host (all requests are intercepted)
EXPO_PUBLIC_E2E=true EXPO_PUBLIC_API_URL=https://api.demo.invalid CI=1 npx expo export --platform web --output-dir /tmp/siamez-dist
```

```bash
# 2. Serve it (SPA fallback) on port 4173
node docs/video/capture/serve.mjs /tmp/siamez-dist 4173
```

```bash
# 3. Capture each language (freelancer + client browser contexts, CDP screencast at 2x)
node docs/video/capture/capture.cjs th /tmp/cap_th
```

```bash
node docs/video/capture/capture.cjs en /tmp/cap_en
```

```bash
# 4. Plan, voice, render and encode -> docs/video/out/siamez-real-*.mp4 and SRTs
docs/video/capture/build-real.sh /tmp/cap_th /tmp/cap_en
```

## Files

- `capture.cjs`: drives the freelancer flow (sign up, verified, dashboard, accept, update with a photo,
  chat, mark as done) and the client side (tracking, review, release funds). It logs taps, focus
  zooms, views and scene marks to `manifest.json`. Set `CAP_DEBUG=1` to log write requests.
- `mock-api.cjs`: the staged backend (amounts in satang, as the app expects).
- `plan.py`: manifest → video timeline. Captured scenes play at 1.5× and slow down, or hold, so the
  voiceover fits. Voice lines are anchored to the events they describe. Skip spans (waits for
  TanStack Query's 30 s `staleTime` to lapse) are cut out.
- `../render/real.js` + `real.html`: the compositor (scenes 1 and 10 stay animated; 2–9 are capture
  frames).

## Notes

- The auth token lives in memory on web, so the capture never reloads a page: it navigates by
  clicking, or with `history.pushState`/`history.back()`.
- Live Transit uses the phone's GPS and does not start in a browser. The video highlights the real
  card and labels it a phone-app feature instead of faking the switch.
- Refetches are triggered with a window-level `visibilitychange` event (what TanStack Query listens
  for on web).
