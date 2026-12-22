import fs from 'node:fs';
import path from 'node:path';
import { askClaude, parseJsonReply } from './claude';
import { ffmpeg } from './ffmpeg';
import type { HeroProfile, Topic } from './types';

export interface Hero { id: number; name: string; slug: string; popularity: number }

/** Shorter biographies cannot fill a video without inventing facts. */
const MIN_LORE_WORDS = 90;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} returned ${res.status}`);
  return (await res.json()) as T;
}

/** Every Dota 2 hero, most played first. */
export async function fetchHeroes(): Promise<Hero[]> {
  const [list, stats] = await Promise.all([
    getJson<{ result: { data: { heroes: Array<{ id: number; name: string; name_loc: string }> } } }>(
      'https://www.dota2.com/datafeed/herolist?language=english'
    ),
    // Popularity only sets the order, so a failure here must not stop the day's video.
    getJson<Array<{ id: number; pub_pick?: number }>>('https://api.opendota.com/api/heroStats').catch(() => []),
  ]);
  const picks = new Map(stats.map((s) => [s.id, s.pub_pick ?? 0]));
  return list.result.data.heroes
    .map((h) => ({
      id: h.id,
      name: h.name_loc,
      slug: h.name.replace('npc_dota_hero_', ''),
      popularity: picks.get(h.id) ?? 0,
    }))
    .sort((a, b) => b.popularity - a.popularity);
}

/** Published on the channel before this tool existed. */
const COVERED_EARLIER = ['enchantress', 'pudge', 'centaur', 'night_stalker', 'slark', 'slardar', 'bristleback'];

/** One video per hero: only heroes the channel does not cover yet, most played first. Rejected heroes come back last. */
export function orderHeroes(heroes: Hero[], done: Topic[], rejected: Topic[] = []): Hero[] {
  const has = (topics: Topic[], id: number) => topics.some((t) => t.heroId === id);
  return heroes
    .filter((h) => !COVERED_EARLIER.includes(h.slug) && !has(done, h.id))
    .sort((a, b) => Number(has(rejected, a.id)) - Number(has(rejected, b.id)) || b.popularity - a.popularity);
}

const simple = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function findHero(heroes: Hero[], query: string): Hero {
  const q = simple(query);
  const exact = heroes.find((h) => simple(h.name) === q || simple(h.slug) === q);
  const partial = q ? heroes.filter((h) => simple(h.name).includes(q)) : [];
  if (exact) return exact;
  if (partial.length === 1) return partial[0];
  throw new Error(partial.length ? `Which one: ${partial.map((h) => h.name).join(', ')}?` : `No Dota 2 hero is called "${query}".`);
}

/** Official biography from dota2.com: the only accepted source of facts. */
export async function fetchLore(heroId: number): Promise<string> {
  const data = await getJson<{ result: { data: { heroes: Array<{ id: number; bio_loc: string }> } } }>(
    `https://www.dota2.com/datafeed/herodata?language=english&hero_id=${heroId}`
  );
  const hero = data.result.data.heroes[0];
  if (hero?.id !== heroId) throw new Error(`dota2.com has no hero ${heroId}`);
  return hero.bio_loc.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

export const hasEnoughLore = (lore: string) => lore.split(' ').length >= MIN_LORE_WORDS;

/** Story, reference picture and a description of the official design. */
export async function buildProfile(topic: Topic, dir: string): Promise<HeroProfile> {
  const [lore, art] = await Promise.all([
    fetchLore(topic.heroId),
    fetch(`https://cdn.cloudflare.steamstatic.com/apps/dota2/videos/dota_react/heroes/renders/${topic.slug}.png`, {
      signal: AbortSignal.timeout(60_000),
    }),
  ]);
  if (!art.ok) throw new Error(`No official artwork for ${topic.hero} (${art.status})`);
  fs.writeFileSync(path.join(dir, 'hero.png'), Buffer.from(await art.arrayBuffer()));
  // The image model accepts references up to 512 px.
  await ffmpeg(
    ['-i', 'hero.png', '-filter_complex',
      'color=0x1a2028:s=512x512[bg];[0]scale=512:512:force_original_aspect_ratio=decrease[h];[bg][h]overlay=(W-w)/2:(H-h)/2',
      '-frames:v', '1', '-q:v', '2', 'hero.jpg'],
    dir
  );
  fs.rmSync(path.join(dir, 'hero.png'));
  const reply = await askClaude(
    `Read hero.jpg, the official design of the Dota 2 hero ${topic.hero}. Their story: ${lore}

Reply with JSON only:
{"look": "25-40 words for an image generator: species, build, skin, hair or head, clothing or armour, weapon, colours. Only what is visible. If there are two characters or a mount, say so.",
"palette": "10-15 words: light, weather and colours that suit this story in a dark-fantasy film"}`,
    { cwd: dir, readFiles: true }
  );
  const { look, palette } = parseJsonReply<{ look: string; palette: string }>(reply);
  if (!look || !palette) throw new Error('The hero description is incomplete');
  return { lore, look, palette };
}
