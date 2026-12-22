import fs from 'node:fs';

const RATE = 48000;

/** Dark drone, wind and a low hit on chosen cuts. Generated here, so there is no music licence to worry about. */
export function writeScore(filePath: string, seconds: number, hits: Array<{ at: number; power: number }>): void {
  const n = Math.round(seconds * RATE);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  let windL = 0;
  let windR = 0;
  // Fixed-seed noise: the same video always gets the same sound.
  let seed = 613;
  const noise = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1);

  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const tension = 0.75 + 0.35 * (t / seconds);
    const drone =
      0.16 * Math.sin(2 * Math.PI * 55 * t) +
      0.1 * Math.sin(2 * Math.PI * 82.41 * t + 0.4) +
      0.05 * Math.sin(2 * Math.PI * 110.6 * t + 0.9) +
      0.025 * Math.sin(2 * Math.PI * 164.8 * t) * (1 + Math.sin(2 * Math.PI * 0.17 * t)) +
      0.018 * Math.sin(2 * Math.PI * 174.6 * t) * (1 + Math.sin(2 * Math.PI * 0.11 * t + 2));
    const gust = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.09 * t + 1);
    windL = windL * 0.965 + noise() * 0.035;
    windR = windR * 0.965 + noise() * 0.035;
    left[i] = drone * tension + windL * gust * 0.7;
    right[i] = drone * tension + windR * gust * 0.7;
  }

  for (const { at, power } of hits) {
    const from = Math.max(0, Math.round(at * RATE));
    let phase = 0;
    for (let i = from; i < Math.min(n, from + 1.8 * RATE); i++) {
      const dt = (i - from) / RATE;
      phase += (2 * Math.PI * (38 + 70 * Math.exp(-9 * dt))) / RATE;
      const s = power * Math.min(1, dt / 0.006) * Math.exp(-2.8 * dt) * Math.sin(phase);
      left[i] += s;
      right[i] += s;
    }
  }

  const fade = Math.round(0.02 * RATE); // Only avoids a click; the loop must not fade out.
  const wav = Buffer.alloc(44 + n * 4);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + n * 4, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const edge = Math.min(1, i / fade, (n - 1 - i) / fade);
    wav.writeInt16LE(Math.round(Math.tanh(left[i]) * edge * 32000), 44 + i * 4);
    wav.writeInt16LE(Math.round(Math.tanh(right[i]) * edge * 32000), 46 + i * 4);
  }
  fs.writeFileSync(filePath, wav);
}
