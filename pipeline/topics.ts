import { HERO_LORE_SEEDS, HOOK_ARCHETYPES, type LoreHeroId } from '../src/utils/viralGrowthKit';
import { HEROES } from './config';
import type { Topic } from './types';

/** Least-used hero first, then that hero's first unused angle. Null when every idea is used. */
export function pickNextTopic(used: Topic[], hero?: LoreHeroId): Topic | null {
  const count = (id: LoreHeroId) => used.filter((t) => t.hero === id).length;
  const heroes = (hero ? [hero] : (Object.keys(HERO_LORE_SEEDS) as LoreHeroId[]))
    .filter((id) => HEROES[id].reference)
    .sort((a, b) => count(a) - count(b));
  for (const id of heroes) {
    const angle = HOOK_ARCHETYPES.find((a) => !used.some((t) => t.hero === id && t.angle === a.id));
    if (angle) return { hero: id, angle: angle.id };
  }
  return null;
}
