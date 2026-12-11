"""Generate the voiceover track with Google Cloud Text-to-Speech.

Usage: python3 tts.py <meta.json> <out.wav> <th|en> [main|cut]

Each subtitle line is synthesised separately (spoken at TTS_SPEED, default 1.15x Thai /
1.1x English). In main mode each scene keeps its planned length or grows just enough to
fit its lines; the plan is written to <out>.timing.json, which render.mjs (VO_TIMING=...)
uses to stretch the scenes and retime the subtitles so picture, voice and subtitles agree.
In cut mode lines are fitted into fixed slots (sped up to 1.25x at most).

Auth: the API key is normally injected by the session's network proxy (a network secret
for texttospeech.googleapis.com, header X-Goog-Api-Key). If the GOOGLE_TTS_API_KEY
environment variable is set, it is sent instead. Set TTS_VOICE to pick a voice by name.
"""
import base64, json, os, subprocess, sys, urllib.request, wave
from pathlib import Path
import numpy as np

SR = 48000
API = "https://texttospeech.googleapis.com/v1"
meta_path, out_path, lang = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
mode = sys.argv[4] if len(sys.argv) > 4 else "main"
meta = json.load(open(meta_path))
code = "th-TH" if lang == "th" else "en-US"
cache = out_path.parent / f"tts-cache-{lang}"
cache.mkdir(parents=True, exist_ok=True)

def call(path, body=None):
    headers = {"Content-Type": "application/json"}
    if os.environ.get("GOOGLE_TTS_API_KEY"):
        headers["X-Goog-Api-Key"] = os.environ["GOOGLE_TTS_API_KEY"]
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"Text-to-Speech API error {e.code}: {e.read().decode()[:400]}")

def pick_voice():
    if os.environ.get("TTS_VOICE"):
        return os.environ["TTS_VOICE"]
    voices = call(f"/voices?languageCode={code}")["voices"]
    names = [v["name"] for v in voices if code in v["languageCodes"]]
    # Warm, confident presenter: prefer the newest neural families, a male voice for Thai
    # (matching the sample freelancer) and a female voice for English, falling back in order.
    prefs = {"th-TH": ["th-TH-Chirp3-HD-Charon", "th-TH-Chirp3-HD-Puck", "th-TH-Chirp3-HD-Fenrir", "th-TH-Neural2-C", "th-TH-Standard-A"],
             "en-US": ["en-US-Chirp3-HD-Aoede", "en-US-Chirp3-HD-Leda", "en-US-Neural2-F", "en-US-Neural2-C"]}[code]
    for p in prefs:
        if p in names: return p
    for fam in ("Chirp3-HD", "Chirp-HD", "Neural2", "Wavenet", "Standard"):
        hit = [n for n in names if fam in n]
        if hit: return sorted(hit)[0]
    return names[0]

def synth(text, voice, rate=1.0):
    key = cache / (base64.urlsafe_b64encode(f"{voice}|{rate}|{text}".encode()).decode()[:120] + ".wav")
    if not key.exists():
        cfg = {"audioEncoding": "LINEAR16", "sampleRateHertz": SR}
        if rate != 1.0: cfg["speakingRate"] = rate
        r = call("/text:synthesize", {"input": {"text": text}, "voice": {"languageCode": code, "name": voice}, "audioConfig": cfg})
        key.write_bytes(base64.b64decode(r["audioContent"]))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(key), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    nz = np.flatnonzero(np.abs(x) > 0.01)  # trim leading/trailing silence
    return x[max(0, nz[0] - 480): nz[-1] + 2400] if len(nz) else x

def tempo(x, f):
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={f:.4f}", "-f", "f64le", "-"], input=x.tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float64)

# cues: (start, end, text)
if mode == "main":
    k = 2 if lang == "th" else 3
    cues = [(c[0], c[1], c[k]) for c in meta["subs"]]
else:  # 15 s cut: one line per beat
    lines = {"th": ["มีทักษะ? เปลี่ยนเป็นรายได้กับ SiamEZ", "เลือกงานที่ใช่ กดรับงาน", "อัปเดตลูกค้าแบบสด ทุกขั้นตอน", "งานเสร็จ รับเงิน", "งานของคุณ เวลาของคุณ ดาวน์โหลด SiamEZ"],
             "en": ["Got skills? Turn them into income with SiamEZ.", "Pick a job. Tap Accept.", "Update clients live, every step.", "Finish the job. Get paid.", "Your work, your schedule. Download SiamEZ."]}[lang]
    cues = list(zip([0.15, 3.1, 6.1, 10.1, 12.0], [2.95, 5.95, 9.95, 11.9, 14.9], lines))

voice = pick_voice()
print("voice:", voice)
SPEED = float(os.environ.get("TTS_SPEED", "1.15" if lang == "th" else "1.1"))
GAP = 0.15
clips = [synth(t, voice) for _, _, t in cues]
clips = [tempo(x, SPEED) if abs(SPEED - 1) > 1e-3 else x for x in clips]
L = lambda x: len(x) / SR
warn = []
if mode == "main":
    # Plan: each scene keeps its planned length, or grows just enough for its lines at a
    # natural pace. Lines stay near their planned beat (scaled with the scene) but never overlap.
    durs, starts = [], []
    for n, a, d, d0 in [(s[0], s[1], s[2], s[3] if len(s) > 3 else s[2]) for s in meta["scenes"]]:
        idx = [i for i, c in enumerate(cues) if a <= c[0] < a + d]
        need = 0.2 + sum(L(clips[i]) for i in idx) + GAP * max(0, len(idx) - 1) + 0.3
        D = max(d, round(need, 2))
        cur, loc = 0.2, []
        for i in idx:
            st = max(cur, (cues[i][0] - a) * D / d)
            loc.append(st); cur = st + L(clips[i]) + GAP
        if loc and loc[-1] + L(clips[idx[-1]]) > D - 0.3:  # alignment pushed too late: pack tightly
            cur, loc = 0.2, []
            for i in idx: loc.append(cur); cur += L(clips[i]) + GAP
        durs.append(D); starts.append(loc)
    acc, place, subs = 0.0, [], []
    for D, loc in zip(durs, starts):
        place += [acc + x for x in loc]; acc += D
    total = acc
    for j, st in enumerate(place):
        nxt = place[j + 1] if j + 1 < len(place) else total
        subs.append([round(st, 3), round(min(nxt - 0.05, st + L(clips[j]) + 0.35), 3)])
    json.dump({"lang": lang, "durations": durs, "subs": subs, "voice": voice, "speed": SPEED},
              open(out_path.with_suffix(".timing.json"), "w"))
    print(f"timeline {total:.2f}s (planned {meta['dur']}s)")
else:
    total = meta["dur"]; place = [c[0] for c in cues]
    for j, (a, b, t) in enumerate(cues):
        if L(clips[j]) > b - a:
            clips[j] = tempo(clips[j], min(1.25, L(clips[j]) / (b - a)))
            if L(clips[j]) > b - a + 0.05: warn.append(f"{a:5.1f}s needs {L(clips[j]):.2f}s, has {b - a:.2f}s: {t}")
track = np.zeros(int((total + 2) * SR))
for st, x in zip(place, clips):
    i0 = int(st * SR); track[i0:i0 + len(x)] += x[: len(track) - i0]
track = track[: int(total * SR)]
track *= 0.89 / max(1e-9, np.abs(track).max())
with wave.open(str(out_path), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(track, -1, 1) * 32767).astype("<i2").tobytes())
print(f"wrote {out_path} ({len(cues)} lines)")
for m in warn: print("TIGHT:", m)
