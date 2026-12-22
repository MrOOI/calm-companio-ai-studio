import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VIDEOS_DIR = path.join(ROOT, 'videos');

dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is empty. Add it to the .env file.`);
  return value;
}

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const VOICE = {
  id: 'q5CoN7ctTjD61mwoNRV0', // "SLARK history"
  model: 'eleven_multilingual_v2',
  settings: { stability: 0.48, similarity_boost: 0.75, style: 0.2, use_speaker_boost: true, speed: 1.0 },
};

export const IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';

/** Finished length we aim for; the voice is nudged by at most the tempo limits to get there. */
export const LENGTH = { targetSec: 32, minSec: 26, maxSec: 38, minTempo: 0.95, maxTempo: 1.12 };

export const IMAGE_STYLE =
  'Cinematic dark fantasy film still, painterly realism, dramatic rim light, strong depth, vertical composition with the subject centred. Characters wear practical, fully covering clothing or armour. No text, no letters, no logos, no watermark, no border.';
