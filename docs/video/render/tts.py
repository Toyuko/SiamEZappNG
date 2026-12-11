"""Generate the voiceover track with Google Cloud Text-to-Speech.

Usage: python3 tts.py <meta.json> <out.wav> <th|en> [main|cut]

Each subtitle cue is synthesised separately and placed at its start time, so the voice
stays in sync with the picture. A line that runs longer than its slot is sped up with
ffmpeg's atempo filter (up to 1.25x). Beyond that it may run into the gap before the next
cue, and the script reports it.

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
    cues = list(zip([0.15, 3.1, 6.1, 10.1, 13.0], [2.95, 5.95, 9.95, 12.95, 14.9], lines))

voice = pick_voice()
print("voice:", voice)
dur = meta["dur"]
track = np.zeros(int((dur + 2) * SR))
warn = []
for i, (a, b, text) in enumerate(cues):
    x = synth(text, voice)
    slot = b - a
    nxt = cues[i + 1][0] if i + 1 < len(cues) else dur - 0.1
    if len(x) / SR > slot:
        f = min(1.25, (len(x) / SR) / slot)
        x = tempo(x, f)
        if len(x) / SR > nxt - a:
            warn.append(f"{a:5.1f}s needs {len(x)/SR:.2f}s, has {nxt - a:.2f}s: {text}")
    i0 = int(a * SR)
    track[i0:i0 + len(x)] += x[: len(track) - i0]
track = track[: int(dur * SR)]
track *= 0.89 / max(1e-9, np.abs(track).max())
with wave.open(str(out_path), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(track, -1, 1) * 32767).astype("<i2").tobytes())
print(f"wrote {out_path} ({len(cues)} lines)")
for m in warn: print("TIGHT:", m)
