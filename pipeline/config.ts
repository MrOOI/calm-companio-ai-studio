import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import type { LoreHeroId } from '../src/utils/viralGrowthKit';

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

export interface HeroVisual {
  dotaId: number;
  /** Picture that keeps the hero identical between scenes. Heroes without one are skipped by auto-pick. */
  reference: string | null;
  look: string;
  palette: string;
}

export const HEROES: Record<LoreHeroId, HeroVisual> = {
  pudge: {
    dotaId: 14,
    reference: 'public/assets/calm-companion-pudge-poster.jpg',
    look: 'a huge obese butcher with pale stitched skin, short green mohawk tuft, patched brown leather apron and iron chains at the waist',
    palette: 'cold blue-grey moonlight, thick mist, muted colours',
  },
  slark: {
    dotaId: 93,
    reference: 'public/assets/calm-companion-slark-predator-poster.jpg',
    look: 'a lean silver-blue fish-like humanoid with a spined head fin, long eel tail, ragged dark loincloth and a short jagged dagger',
    palette: 'deep teal underwater light, drifting silt, heavy shadow',
  },
  'night-stalker': {
    dotaId: 60,
    reference: 'public/assets/calm-companion-night-stalker-poster.jpg',
    look: 'a towering muscular dark-blue night demon with a ridged bald head, pale glowing eyes, clawed hands and vast bat wings',
    palette: 'near-black midnight blue, pale moonlight, rolling fog',
  },
  enchantress: {
    dotaId: 58,
    reference: 'public/assets/calm-companion-enchantress-poster.jpg',
    look: 'an adult deer-centaur woman with auburn braided hair, pink flower wreath, pointed ears, a modest full green leaf tunic, spotted fawn body and a golden spear',
    palette: 'emerald forest light, drifting pollen, soft mist',
  },
  'centaur-warrunner': {
    dotaId: 96,
    reference: 'public/assets/calm-companion-centaur-poster.jpg',
    look: 'a colossal purple-skinned horned centaur warrior with spiked leather armour, a great golden belt and a heavy battle axe',
    palette: 'dusty amber desert light, long shadows, drifting sand',
  },
  slardar: {
    dotaId: 28,
    reference: 'public/assets/calm-companion-slardar-poster.jpg',
    look: 'an armoured blue-green sea serpent guardian with a finned head, glowing lure, coiled serpent tail and a golden trident',
    palette: 'abyssal teal light shafts, sunken ruins, floating particles',
  },
  bristleback: {
    dotaId: 99,
    reference: null, // The old poster shows a human, not Bristleback.
    look: 'a burly tusked boar-like beast man with a back full of long sharp quills and leather brawler straps',
    palette: 'warm tavern lantern light against cold rain, heavy shadow',
  },
};

export const IMAGE_STYLE =
  'Cinematic dark fantasy film still, painterly realism, dramatic rim light, strong depth, vertical composition with the subject centred. No text, no letters, no logos, no watermark, no border.';
