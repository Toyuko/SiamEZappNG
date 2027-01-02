#!/usr/bin/env node
/**
 * Generates `assets/sounds/ez_trumpet.wav`, the SiamEZ "EZ" elephant trumpet used for
 * every notification. The sound is fully synthesised here (no samples), so it is ours
 * to ship. Re-run to rebuild it byte-for-byte (the noise uses a seeded PRNG):
 *
 *   node scripts/generate-ez-trumpet.mjs [outputPath]
 *
 * Format: mono, 16-bit PCM, 44.1 kHz, ~1.5 s, peak normalised to −1 dBFS.
 * Shape: a short low "E" honk, a breath, then a rising, rasping "Z" trumpet with vibrato
 * that droops at the end — the two syllables of "EZ".
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const SAMPLE_RATE = 44_100;
const DURATION_S = 1.5;
const PEAK_DBFS = -1;
const HARMONICS = 14;

const out = resolve(process.argv[2] ?? 'assets/sounds/ez_trumpet.wav');

// Deterministic PRNG (mulberry32) so the asset is reproducible.
let seed = 0x5ea5e2;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const smoothstep = (x) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** One trumpet "syllable". Returns pitch (Hz) and amplitude at local time `t`. */
function syllable(t, len, { startHz, peakHz, endHz, rise, attack, release, vibratoDepth }) {
  if (t < 0 || t > len) return null;
  const up = smoothstep(t / rise);
  const down = smoothstep((t - (len - release * 1.6)) / (release * 1.6));
  let hz = startHz + (peakHz - startHz) * up;
  hz += (endHz - peakHz) * down;
  // Vibrato fades in after the rise, like a held trumpet call.
  const vib = 1 + vibratoDepth * smoothstep((t - rise) / 0.12) * Math.sin(2 * Math.PI * 6.2 * t);
  hz *= vib;
  const env = smoothstep(t / attack) * (1 - smoothstep((t - (len - release)) / release));
  return { hz, amp: env };
}

const SYLLABLES = [
  // "E": short, lower honk.
  {
    start: 0.0,
    len: 0.3,
    gain: 0.75,
    opts: { startHz: 260, peakHz: 420, endHz: 380, rise: 0.08, attack: 0.02, release: 0.08, vibratoDepth: 0.0 },
  },
  // "Z": the main rising trumpet.
  {
    start: 0.38,
    len: 1.08,
    gain: 1.0,
    opts: { startHz: 330, peakHz: 760, endHz: 520, rise: 0.22, attack: 0.03, release: 0.22, vibratoDepth: 0.03 },
  },
];

const total = Math.round(SAMPLE_RATE * DURATION_S);
const samples = new Float64Array(total);
const phases = SYLLABLES.map(() => 0);
let roughness = 0; // low-passed noise used for the elephant "rasp"

for (let i = 0; i < total; i += 1) {
  const time = i / SAMPLE_RATE;
  roughness += 0.004 * ((random() * 2 - 1) - roughness);
  let value = 0;

  SYLLABLES.forEach((s, index) => {
    const state = syllable(time - s.start, s.len, s.opts);
    if (!state) return;
    phases[index] += (2 * Math.PI * state.hz) / SAMPLE_RATE;
    const phase = phases[index];

    // Brassy spectrum: harmonics falling off slowly, brighter as the note gets louder.
    let tone = 0;
    for (let n = 1; n <= HARMONICS; n += 1) {
      tone += Math.sin(n * phase) / n ** (1.25 - 0.45 * state.amp);
    }
    // Sub-harmonic growl and rasp (amplitude roughness) give the animal character.
    tone += 0.35 * Math.sin(phase / 2);
    tone *= 1 + 6 * roughness;
    const breath = (random() * 2 - 1) * 0.08;

    // Soft saturation, like an overblown horn.
    value += s.gain * state.amp * Math.tanh(0.9 * tone + breath);
  });

  samples[i] = value;
}

// Simple one-pole DC blocker, then normalise to the target peak.
let prevIn = 0;
let prevOut = 0;
let peak = 0;
for (let i = 0; i < total; i += 1) {
  const y = samples[i] - prevIn + 0.995 * prevOut;
  prevIn = samples[i];
  prevOut = y;
  samples[i] = y;
  peak = Math.max(peak, Math.abs(y));
}
const target = 10 ** (PEAK_DBFS / 20);
const scale = peak > 0 ? target / peak : 1;

const dataBytes = total * 2;
const buffer = Buffer.alloc(44 + dataBytes);
buffer.write('RIFF', 0, 'ascii');
buffer.writeUInt32LE(36 + dataBytes, 4);
buffer.write('WAVE', 8, 'ascii');
buffer.write('fmt ', 12, 'ascii');
buffer.writeUInt32LE(16, 16); // PCM chunk size
buffer.writeUInt16LE(1, 20); // PCM
buffer.writeUInt16LE(1, 22); // mono
buffer.writeUInt32LE(SAMPLE_RATE, 24);
buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
buffer.writeUInt16LE(2, 32); // block align
buffer.writeUInt16LE(16, 34); // bits per sample
buffer.write('data', 36, 'ascii');
buffer.writeUInt32LE(dataBytes, 40);
for (let i = 0; i < total; i += 1) {
  const v = Math.max(-1, Math.min(1, samples[i] * scale));
  buffer.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, buffer);
console.log(`Wrote ${out} (${(total / SAMPLE_RATE).toFixed(2)} s, peak ${PEAK_DBFS} dBFS)`);
