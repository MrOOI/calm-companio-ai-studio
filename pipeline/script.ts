import { HERO_LORE_SEEDS, HOOK_ARCHETYPES } from '../src/utils/viralGrowthKit';
import { askClaude, parseJsonReply } from './claude';
import { HEROES } from './config';
import type { Topic, VideoScript } from './types';

const WORDS = { min: 66, max: 84, perScene: 14 };

/** Official biography from dota2.com: the only accepted source of facts. */
export async function fetchOfficialLore(topic: Topic): Promise<string> {
  const { dotaId } = HEROES[topic.hero];
  const res = await fetch(`https://www.dota2.com/datafeed/herodata?language=english&hero_id=${dotaId}`, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`dota2.com returned ${res.status} for the hero biography`);
  const data = (await res.json()) as {
    result: { data: { heroes: Array<{ name_loc: string; bio_loc: string }> } };
  };
  const hero = data.result.data.heroes[0];
  if (hero?.name_loc !== HERO_LORE_SEEDS[topic.hero].name) {
    throw new Error(`Hero id ${dotaId} is "${hero?.name_loc}", expected ${HERO_LORE_SEEDS[topic.hero].name}`);
  }
  return hero.bio_loc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Rules a machine can check. Returns the problems found. */
export function findScriptProblems(script: VideoScript, heroName: string): string[] {
  const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
  if (
    ![script.title, script.description, script.hookText, script.pinnedComment].every(isText) ||
    !Array.isArray(script.tags) ||
    !Array.isArray(script.scenes) ||
    !script.scenes.every((s) => isText(s.narration) && isText(s.image) && typeof s.showsHero === 'boolean')
  ) {
    return ['Some JSON fields are missing or have the wrong type.'];
  }
  const problems: string[] = [];
  const { scenes } = script;
  if (scenes.length < 7 || scenes.length > 8) problems.push(`Has ${scenes.length} scenes; needs 7 or 8.`);
  const total = scenes.reduce((n, s) => n + countWords(s.narration), 0);
  if (total < WORDS.min || total > WORDS.max) {
    problems.push(`Narration has ${total} words; needs ${WORDS.min}-${WORDS.max}.`);
  }
  if (scenes.length && countWords(scenes[0].narration) > 10) problems.push('Scene 1 is over 10 words.');
  scenes.forEach((s, i) => {
    if (countWords(s.narration) > WORDS.perScene) {
      problems.push(`Scene ${i + 1} is over ${WORDS.perScene} words, so its picture would stay too long.`);
    }
  });
  if (countWords(script.hookText) > 5) problems.push('hookText is over 5 words.');
  if (script.title.length > 90) problems.push('Title is over 90 characters.');
  const early = scenes.slice(0, Math.floor(scenes.length / 2)).map((s) => s.narration).join(' ');
  if (early.toLowerCase().includes(heroName.toLowerCase())) {
    problems.push('The hero is named in the first half; reveal the name later.');
  }
  if (scenes.some((s) => /[<>[\]{}*#]/.test(s.narration))) problems.push('Narration contains markup or symbols.');
  return problems;
}

async function checkLore(script: VideoScript, lore: string, cwd: string): Promise<string[]> {
  const reply = await askClaude(
    `You fact-check Dota 2 lore videos. Compare the script with the official biography.
Report only claims that contradict it, or that invent specific facts it does not support (numbers, names, places, events, motives). Atmosphere, rhetorical phrasing and fair paraphrase are fine.

OFFICIAL BIOGRAPHY:
${lore}

SCRIPT TITLE: ${script.title}
ON-SCREEN HOOK: ${script.hookText}
DESCRIPTION: ${script.description}
NARRATION:
${script.scenes.map((s, i) => `${i + 1}. ${s.narration}`).join('\n')}

Reply with JSON only: {"issues": ["..."]}. Use an empty list if everything is supported.`,
    { cwd }
  );
  const { issues } = parseJsonReply<{ issues: string[] }>(reply);
  if (!Array.isArray(issues)) throw new Error('Lore check returned no issues list');
  return issues;
}

export async function writeScript(topic: Topic, lore: string, cwd: string): Promise<VideoScript> {
  const seed = HERO_LORE_SEEDS[topic.hero];
  const angle = seed.hookAngles[topic.angle];
  const archetype = HOOK_ARCHETYPES.find((a) => a.id === topic.angle)!;
  const visual = HEROES[topic.hero];

  const brief = `You write 32-second YouTube Shorts for "Dota Mythos", a dark-fantasy lore channel with one grave, restrained narrator.

HERO: ${seed.name}, ${seed.titleAlias}
OFFICIAL BIOGRAPHY (the only source of facts):
${lore}

ANGLE: ${archetype.label}. Formula: ${archetype.formula}
ROUGH IDEA (its facts may be invented; keep only what the biography supports):
"${angle.spokenHook}" / on screen: "${angle.onScreenWords}" / title: "${angle.shortTitle}"

STRUCTURE, 7 or 8 scenes, ${WORDS.min}-${WORDS.max} spoken words in total (aim for 75):
- Scene 1: the hook, at most 10 words, an immediate contradiction or secret. Do not name the hero.
- Scenes 2-4: three quick escalations.
- Scenes 5-6: the dark turning point.
- Last 1-2 scenes: name the hero, then end on a line that flows naturally back into scene 1 when the video loops.
No scene may have more than ${WORDS.perScene} words. Never name the hero in the first half. Short, plain, spoken sentences that sound human. Concrete images over adjectives. No "but little did they know", no "not X, but Y" patterns, no clickbait lies, no markup, no numerals.

IMAGES: for each scene, one vivid shot in 25-45 words: subject, action, framing (vary extreme close-up, wide, low angle, from behind, silhouette), setting, light. Palette: ${visual.palette}. Each shot must be a different composition and must show what the narration says. Hint at horror through shadow and objects: no gore, organs, severed parts or visible corpses. No text in the picture. Do not describe the hero's looks; just call them "the hero" and set showsHero to true. Scenes without the hero: showsHero false and do not mention them. Before the name reveal, show the hero only from behind, in silhouette or as a detail. Use the hero in 3-5 scenes. Scene 1 and the last scene should share a similar setting and light, for the loop.

Reply with JSON only:
{"title": "under 70 characters, ends with #shorts", "description": "2-3 sentences, then a line of 3 hashtags", "tags": ["8-12 search tags"], "pinnedComment": "a question that invites replies", "hookText": "2-4 words shown big on screen", "scenes": [{"narration": "...", "image": "...", "showsHero": false}]}`;

  let feedback = '';
  for (let attempt = 1; attempt <= 4; attempt++) {
    const script = parseJsonReply<VideoScript>(await askClaude(brief + feedback, { cwd }));
    let problems = findScriptProblems(script, seed.name);
    if (!problems.length) problems = await checkLore(script, lore, cwd);
    if (!problems.length) return script;
    console.log(`   attempt ${attempt} needs changes: ${problems.join(' | ')}`);
    feedback = `\n\nYOUR PREVIOUS DRAFT:\n${JSON.stringify(script)}\n\nFIX THESE PROBLEMS, keep what works:\n- ${problems.join('\n- ')}`;
  }
  throw new Error('No script passed the checks after 4 attempts. Run again, or try another angle.');
}
