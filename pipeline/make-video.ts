import fs from 'node:fs';
import path from 'node:path';
import { HERO_LORE_SEEDS, HOOK_ARCHETYPES, type HookArchetypeId, type LoreHeroId } from '../src/utils/viralGrowthKit';
import { HEROES, LENGTH, ROOT, VIDEOS_DIR } from './config';
import { makeImages, sceneImage } from './images';
import { checkVideo, renderVideo } from './render';
import { fetchOfficialLore, writeScript } from './script';
import { pickNextTopic } from './topics';
import type { Topic, VideoScript } from './types';
import { type Alignment, buildTimeline, recordVoice } from './voice';

const STEPS = ['script', 'voice', 'images', 'render'] as const;
type Step = (typeof STEPS)[number];

const USAGE = `Usage:
  npm run make-video                      next unused idea
  npm run make-video -- pudge             next unused idea for one hero
  npm run make-video -- pudge blindspot   one exact idea
  npm run make-video -- --redo images     latest video again, from: ${STEPS.join(', ')}

Heroes: ${Object.keys(HERO_LORE_SEEDS).join(', ')}
Angles: ${HOOK_ARCHETYPES.map((a) => a.id).join(', ')}
A failed run continues where it stopped.`;

const readJson = <T>(file: string) => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
const writeJson = (file: string, data: unknown) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

interface Job { dir: string; topic: Topic; done: boolean }

function listJobs(): Job[] {
  if (!fs.existsSync(VIDEOS_DIR)) return [];
  return fs
    .readdirSync(VIDEOS_DIR)
    .map((name) => path.join(VIDEOS_DIR, name))
    .filter((dir) => fs.existsSync(path.join(dir, 'topic.json')))
    .map((dir) => ({
      dir,
      topic: readJson<Topic>(path.join(dir, 'topic.json')),
      done: fs.existsSync(path.join(dir, 'report.json')),
    }))
    .sort((a, b) => fs.statSync(path.join(a.dir, 'topic.json')).mtimeMs - fs.statSync(path.join(b.dir, 'topic.json')).mtimeMs);
}

function clearFrom(step: Step, dir: string) {
  const files = fs.readdirSync(dir);
  const remove = (match: (f: string) => boolean) => files.filter(match).forEach((f) => fs.rmSync(path.join(dir, f), { force: true }));
  remove((f) => ['report.json', 'video.mp4'].includes(f));
  if (step === 'script') remove((f) => f === 'script.json');
  if (step === 'script' || step === 'voice') remove((f) => ['voice.mp3', 'voice.json'].includes(f));
  if (step === 'script' || step === 'images') remove((f) => f === 'images.json' || /^scene-\d+\.jpg$/.test(f));
}

function chooseJob(args: string[]): Job {
  const jobs = listJobs();
  const redoAt = args.indexOf('--redo');
  if (redoAt >= 0) {
    const step = args[redoAt + 1] as Step;
    const [hero, angle] = args.filter((_, i) => i !== redoAt && i !== redoAt + 1);
    const job = jobs.filter((j) => (!hero || j.topic.hero === hero) && (!angle || j.topic.angle === angle)).at(-1);
    if (!STEPS.includes(step) || !job) throw new Error(`Nothing to redo.\n\n${USAGE}`);
    clearFrom(step, job.dir);
    return { ...job, done: false };
  }

  const [hero, angle] = args as [LoreHeroId?, HookArchetypeId?];
  if ((hero && !HEROES[hero]) || (angle && !HOOK_ARCHETYPES.some((a) => a.id === angle))) throw new Error(USAGE);
  const unfinished = jobs.find((j) => !j.done && (!hero || j.topic.hero === hero) && (!angle || j.topic.angle === angle));
  if (unfinished) return unfinished;

  const topic = hero && angle ? { hero, angle } : pickNextTopic(jobs.map((j) => j.topic), hero);
  if (!topic) throw new Error('No unused ideas left. Add more in src/utils/viralGrowthKit.ts, or add a hero reference image.');
  if (jobs.some((j) => j.topic.hero === topic.hero && j.topic.angle === topic.angle)) {
    throw new Error('That idea already has a video. Use --redo to make it again.');
  }
  const dir = path.join(VIDEOS_DIR, `${new Date().toISOString().slice(0, 10)}-${topic.hero}-${topic.angle}`);
  fs.mkdirSync(dir, { recursive: true });
  writeJson(path.join(dir, 'topic.json'), topic);
  return { dir, topic, done: false };
}

/** Runs a step only when its result file is missing, so nothing is paid for twice. */
async function step<T>(label: string, file: string, work: () => Promise<T>): Promise<T> {
  if (fs.existsSync(file)) {
    console.log(`✓ ${label} (already done)`);
    return readJson<T>(file);
  }
  console.log(`… ${label}`);
  const started = Date.now();
  const result = await work();
  writeJson(file, result);
  console.log(`✓ ${label} (${Math.round((Date.now() - started) / 1000)}s)`);
  return result;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help')) return console.log(USAGE);
  const { dir, topic } = chooseJob(args);
  const heroName = HERO_LORE_SEEDS[topic.hero].name;
  const at = (file: string) => path.join(dir, file);
  console.log(`\n${heroName} / ${topic.angle}\n${path.relative(ROOT, dir)}\n`);

  const script = await step<VideoScript>('Script and lore check', at('script.json'), async () =>
    writeScript(topic, await fetchOfficialLore(topic), dir)
  );
  const alignment = await step<Alignment>('Voice', at('voice.json'), () => recordVoice(script, at('voice.mp3')));
  const imageProblems = await step<string[]>('Images and review', at('images.json'), () => makeImages(script, topic, dir));

  const timeline = buildTimeline(script, alignment);
  const report = await step('Edit and final check', at('report.json'), async () => {
    await renderVideo(script, timeline, heroName, dir);
    const check = await checkVideo(dir, timeline, LENGTH);
    fs.copyFileSync(at(sceneImage(0)), at('thumbnail.jpg'));
    return { ...check, problems: [...imageProblems, ...check.problems], tempo: timeline.tempo };
  });

  console.log(`\n${script.title}\n${at('video.mp4')}\n${report.seconds.toFixed(1)}s, ${report.lufs} LUFS`);
  if (report.problems.length) console.log(`\nPlease look at:\n- ${report.problems.join('\n- ')}`);
}

main().catch((err) => {
  console.error(`\n${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
