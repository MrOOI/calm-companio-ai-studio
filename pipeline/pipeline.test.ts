import test from 'node:test';
import assert from 'node:assert/strict';
import { HOOK_ARCHETYPES } from '../src/utils/viralGrowthKit';
import { buildAss, groupWords } from './captions';
import { parseJsonReply } from './claude';
import { planShots } from './render';
import { findScriptProblems } from './script';
import { pickNextTopic } from './topics';
import type { Topic, VideoScript } from './types';
import { buildTimeline } from './voice';

const makeScript = (narrations: string[]): VideoScript => ({
  title: 'T #shorts', description: 'D', tags: ['a'], pinnedComment: 'P?', hookText: 'NOTHING ROTS',
  scenes: narrations.map((narration) => ({ narration, image: 'a shot', showsHero: false })),
});

function fakeAlignment(script: VideoScript, perChar: number, lead = 0.5) {
  const characters = [...script.scenes.map((s) => s.narration).join('\n\n')];
  return {
    characters,
    character_start_times_seconds: characters.map((_, i) => lead + i * perChar),
    character_end_times_seconds: characters.map((_, i) => lead + (i + 1) * perChar),
  };
}

test('timeline trims the lead-in, orders the cuts and lands near the target length', () => {
  const script = makeScript(Array.from({ length: 7 }, () => 'Nothing buried here will ever rot away, no matter how deep.'));
  const t = buildTimeline(script, fakeAlignment(script, 0.08));
  assert.ok(Math.abs(t.words[0].start - 0.1) < 0.05);
  assert.equal(t.sceneFrames.length, 8);
  assert.equal(t.sceneFrames[0], 0);
  assert.ok(t.sceneFrames.every((f, i) => i === 0 || f > t.sceneFrames[i - 1]));
  assert.ok(Math.abs(t.totalFrames / 30 - 32) < 2);
  assert.equal(planShots(t.sceneFrames).reduce((n, s) => n + s.frames, 0), t.totalFrames);
});

test('timeline rejects timings that belong to another script', () => {
  const a = makeScript(['One line.']);
  assert.throws(() => buildTimeline(makeScript(['Other line.']), fakeAlignment(a, 0.1)), /do not match/);
});

test('captions stay short, do not cross sentences and never overlap', () => {
  const script = makeScript(['He works all night. Nobody ever comes.', 'The blades grow sharper every single year.']);
  const t = buildTimeline(script, fakeAlignment(script, 0.07));
  const groups = groupWords(t.words);
  assert.ok(groups.every((g) => g.length <= 4 && new Set(g.map((w) => w.scene)).size === 1));
  assert.equal(groups[0].at(-1)!.text, 'night.');
  const events = [...buildAss(t, 'HOOK', 2).matchAll(/Dialogue: 1,([\d:.]+),([\d:.]+)/g)];
  assert.equal(events.length, t.words.length);
  events.forEach((e, i) => assert.ok(e[1] < e[2] && (i === 0 || events[i - 1][2] <= e[1])));
});

test('script rules catch an early reveal, a wrong length and missing fields', () => {
  const problems = findScriptProblems(makeScript(['Pudge works at night.', 'a', 'b', 'c', 'd', 'e', 'f']), 'Pudge');
  assert.ok(problems.some((p) => p.includes('first half')));
  assert.ok(problems.some((p) => p.includes('words')));
  const long = findScriptProblems(makeScript(['a', Array(15).fill('word').join(' ')]), 'Pudge');
  assert.ok(long.some((p) => p.startsWith('Scene 2 is over')));
  assert.equal(findScriptProblems({ title: 'x' } as VideoScript, 'Pudge').length, 1);
});

test('topics rotate heroes, skip used ideas and skip heroes without a reference', () => {
  const used: Topic[] = [];
  for (;;) {
    const next = pickNextTopic(used);
    if (!next) break;
    assert.ok(!used.some((t) => t.hero === next.hero && t.angle === next.angle));
    used.push(next);
  }
  assert.equal(used.length, 6 * HOOK_ARCHETYPES.length);
  assert.equal(new Set(used.slice(0, 6).map((t) => t.hero)).size, 6);
  assert.equal(pickNextTopic([], 'bristleback'), null);
});

test('JSON is found inside a wrapped reply', () => {
  assert.deepEqual(parseJsonReply('```json\n[{"scene":1}]\n```'), [{ scene: 1 }]);
  assert.throws(() => parseJsonReply('sorry'), /JSON/);
});
