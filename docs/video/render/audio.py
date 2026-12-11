"""Music bed + sound effects for the SiamEZ freelancer video.

Usage: python3 audio.py <meta.json> <outdir> [main|cut]
Writes music.wav, sfx.wav and mix.wav (48 kHz stereo). The music is an original,
synthesised 110 BPM pop bed (I-V-vi-IV); SFX are synthesised clicks/whooshes plus the
app's own ez_trumpet.wav and ez_notification.wav from assets/sounds.
"""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

SR = 48000
HERE = Path(__file__).resolve().parent
SOUNDS = HERE.parents[2] / "assets" / "sounds"
rng = np.random.default_rng(7)

meta = json.load(open(sys.argv[1]))
out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
mode = sys.argv[3] if len(sys.argv) > 3 else "main"
DUR = meta["dur"]
N = int(DUR * SR) + SR

def load(name):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SOUNDS / name), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)

def env(n, a=0.005, d=0.3):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)

def add(buf, at, sig, gain=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    sig = sig[: len(buf) - i]
    buf[i:i + len(sig)] += sig * gain

def tone(f, dur, harm=(1,), a=0.005, d=0.3, detune=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(h_amp * np.sin(2 * np.pi * f * (k + 1) * t * (1 + detune)) for k, h_amp in enumerate(harm))
    return s * env(n, a, d)

def midi(m): return 440 * 2 ** ((m - 69) / 12)

# ---------------- music ----------------
BPM = 110; BEAT = 60 / BPM; BAR = 4 * BEAT
CH = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]  # C G Am F
ROOT = [48, 43, 45, 41]
L = np.zeros(N); R = np.zeros(N)
if mode == "main" and meta.get("scenes"):
    end_drums = meta["scenes"][-1][1]; final_hit = end_drums + 1.0  # closing scene
else:
    end_drums = final_hit = 13.0
nbars = int(final_hit / BAR) + 1
for b in range(nbars):
    t0 = b * BAR
    if t0 >= final_hit: break
    c = CH[b % 4]; r = ROOT[b % 4]
    intro = mode == "main" and b < 1
    # pad: soft stacked harmonics, slow attack, whole bar
    for k, m in enumerate(c):
        p = tone(midi(m), BAR + 0.3, harm=(1, .35, .15, .08), a=0.25, d=2.5, detune=0.002 * (k - 1))
        add(L, t0, p, 0.035); add(R, t0, p, 0.035 * 0.9)
    # pluck arpeggio in eighths
    arp = [c[0] + 12, c[1] + 12, c[2] + 12, c[1] + 12, c[0] + 24, c[2] + 12, c[1] + 12, c[2] + 12]
    for i, m in enumerate(arp):
        p = tone(midi(m), 0.4, harm=(1, .5, .25), a=0.002, d=0.12)
        pan = 0.35 if i % 2 else -0.35
        add(L, t0 + i * BEAT / 2, p, 0.05 * (1 - pan)); add(R, t0 + i * BEAT / 2, p, 0.05 * (1 + pan))
    if intro: continue
    if t0 >= end_drums: continue
    # bass
    for at in (0, 1.5 * BEAT, 2 * BEAT, 3.5 * BEAT):
        bs = tone(midi(r - 12 if at == 0 else r), 0.45, harm=(1, .3), a=0.004, d=0.25)
        add(L, t0 + at, np.tanh(bs * 1.5), 0.10); add(R, t0 + at, np.tanh(bs * 1.5), 0.10)
    # kick on every beat
    for q in range(4):
        n = int(0.3 * SR); t = np.arange(n) / SR
        f = 45 + 80 * np.exp(-t / 0.03)
        k = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12)
        add(L, t0 + q * BEAT, k, 0.16); add(R, t0 + q * BEAT, k, 0.16)
    # clap on 2 and 4
    for q in (1, 3):
        n = int(0.18 * SR); nz = rng.standard_normal(n)
        nz = np.diff(nz, prepend=0) * env(n, 0.001, 0.05)
        add(L, t0 + q * BEAT, nz, 0.035); add(R, t0 + q * BEAT, nz, 0.035)
    # hats on off-beats
    for q in range(4):
        n = int(0.05 * SR); h = np.diff(np.diff(rng.standard_normal(n), prepend=0), prepend=0) * env(n, 0.0005, 0.015)
        add(L, t0 + q * BEAT + BEAT / 2, h, 0.012); add(R, t0 + q * BEAT + BEAT / 2, h, 0.018)

# final chord (C major, bright) with a long ring
for m in (48, 60, 64, 67, 72, 76):
    p = tone(midi(m), DUR - final_hit + 1, harm=(1, .4, .2, .1), a=0.01, d=1.6)
    add(L, final_hit, p, 0.06); add(R, final_hit, p, 0.06)
music = np.stack([L, R], 1)[: int(DUR * SR)]
fade = int(1.2 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None]
music[: int(0.05 * SR)] *= np.linspace(0, 1, int(0.05 * SR))[:, None]

# ---------------- sfx ----------------
S = np.zeros(N)
trumpet = load("ez_trumpet.wav"); notify = load("ez_notification.wav")
def click():
    n = int(0.04 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1800 * t) * 0.6 + rng.standard_normal(n) * 0.3) * np.exp(-t / 0.006)
def whoosh(d=0.45):
    n = int(d * SR); x = rng.standard_normal(n)
    x = np.convolve(x, np.ones(24) / 24, mode="same")  # crude lowpass
    shape = np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * shape * 2.2
def chime(fs, d=0.6, gap=0.09):
    out = np.zeros(int((d + gap * len(fs)) * SR))
    for i, f in enumerate(fs):
        s = tone(f, d, harm=(1, .3, .12), a=0.002, d=0.25); j = int(i * gap * SR); out[j:j + len(s)] += s
    return out
SFX = {
    "tap": (click(), 0.35), "whoosh": (whoosh(), 0.10), "swish": (whoosh(0.3), 0.08),
    "pop": (tone(880, 0.15, harm=(1, .5), a=0.001, d=0.05), 0.18), "tick": (tone(1318.5, 0.2, harm=(1, .3), a=0.001, d=0.07), 0.16),
    "blip": (tone(1046.5, 0.18, harm=(1,), a=0.002, d=0.06), 0.14), "send": (whoosh(0.22), 0.09),
    "success": (chime([784, 988, 1175, 1568]), 0.16), "ding": (chime([1568, 2093], 0.9, 0.07), 0.22),
    "chord": (np.zeros(10), 0.0), "trumpet": (trumpet, 0.55), "notify": (notify, 0.45),
}
for at, kind in meta["ev"]:
    sig, g = SFX.get(kind, (None, 0))
    if sig is not None: add(S, at, sig, g)
sfx = np.stack([S, S], 1)[: int(DUR * SR)]

def write(name, x):
    x = np.clip(x, -1, 1)
    with wave.open(str(out / name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())

def norm(x, peak):
    m = np.abs(x).max(); return x * (peak / m) if m > 0 else x
music = norm(music, 0.5)   # bed level leaves headroom for a voiceover
sfx = norm(sfx, 0.7)
write("music.wav", music); write("sfx.wav", sfx); write("mix.wav", norm(music * 1.25 + sfx, 0.89))
print("ok", DUR, len(meta["ev"]), "events")
