import { HOOK_ARCHETYPES } from '../src/utils/viralGrowthKit';
import { askClaude, parseJsonReply } from './claude';
import type { ChannelMemory, Hook, HeroProfile, Topic } from './types';

interface Candidate { style: string; spoken: string; onScreen: string; promise: string }

export function describeMemory(memory: ChannelMemory): string {
  const parts: string[] = [];
  if (memory.recent.length) {
    parts.push(`RECENT VIDEOS (do not repeat their wording, sentence shape or style):\n${memory.recent.map((r) => `- ${r}`).join('\n')}`);
  }
  if (memory.results.length) {
    parts.push(`REAL RESULTS, best first (lean towards what works; small differences are noise):\n${memory.results.map((r) => `- ${r}`).join('\n')}`);
  }
  if (memory.rejections.length) {
    parts.push(`THE OWNER REJECTED VIDEOS FOR THESE REASONS (avoid them):\n${memory.rejections.map((r) => `- ${r}`).join('\n')}`);
  }
  return parts.join('\n\n');
}

/** Writes eight hooks, then has a separate judge pick the strongest true one. */
export async function chooseHook(topic: Topic, lore: string, memory: ChannelMemory, cwd: string): Promise<Hook> {
  const context = describeMemory(memory);
  const { hooks } = parseJsonReply<{ hooks: Candidate[] }>(
    await askClaude(
      `You write opening lines for "Dota Mythos", dark-fantasy lore Shorts. A viewer decides within one second whether to swipe.

HERO: ${topic.hero} (never name them in a hook)
OFFICIAL BIOGRAPHY, the only source of facts:
${lore}

Find the strangest, most human or most disturbing facts in it. Write 8 hooks that differ in both fact and style. Styles to draw from, or invent better ones:
${HOOK_ARCHETYPES.map((a) => `- ${a.label}: ${a.formula}`).join('\n')}
- Impossible fact, stated flatly
- A choice nobody should have to make
- A question the viewer cannot answer

Rules: at most 10 spoken words, plain English, one clear picture, understandable by someone who has never played Dota, opens a question that only the rest of the story answers, fully true to the biography. No vague drama ("a dark secret", "you won't believe").

${context}

Reply with JSON only: {"hooks": [{"style": "...", "spoken": "...", "onScreen": "2-4 words", "promise": "the question it opens, and the fact that answers it"}]}`,
      { cwd, model: 'opus' }
    )
  );
  if (!Array.isArray(hooks) || hooks.length < 4) throw new Error('Too few hooks were written');

  const verdict = parseJsonReply<{ best: number; score: number; why: string }>(
    await askClaude(
      `You judge opening lines for YouTube Shorts and are hard to impress. Imagine a tired viewer scrolling fast, who may not play Dota.

BIOGRAPHY: ${lore}

HOOKS:
${hooks.map((h, i) => `${i + 1}. "${h.spoken}" | on screen: "${h.onScreen}" | opens: ${h.promise}`).join('\n')}

${context}

First discard any hook the biography does not support. Then rank by: would they stop scrolling (most important), is it instantly clear, does it demand an answer, does the story pay it off, is it different from the recent videos.
Reply with JSON only: {"best": <number>, "score": <1-10>, "why": "one sentence"}`,
      { cwd }
    )
  );
  const winner = hooks[verdict.best - 1];
  if (!winner?.spoken || !winner.onScreen) throw new Error('The hook judge gave no valid choice');
  return { ...winner, score: verdict.score, why: verdict.why };
}
