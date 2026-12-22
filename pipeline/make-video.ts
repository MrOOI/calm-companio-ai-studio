import fs from 'node:fs';
import path from 'node:path';
import { LENGTH } from './config';
import { buildProfile, fetchHeroes, fetchLore, findHero, hasEnoughLore, orderHeroes } from './heroes';
import { chooseHook } from './hooks';
import { makeImages, sceneImage } from './images';
import { type Job, STATS_FILE, type Stats, channelMemory, createJob, failures, isTemporary, listJobs, lock, readJson, writeJson } from './jobs';
import { checkVideo, renderVideo } from './render';
import { writeScript } from './script';
import type { HeroProfile, Hook, VideoScript } from './types';
import { type Alignment, buildTimeline, recordVoice } from './voice';

const STEPS = ['hook', 'script', 'voice', 'images', 'render'] as const;
type Step = (typeof STEPS)[number];

const USAGE = `Usage:
  npm run make-video                 next hero without a video, most played first
  npm run make-video juggernaut      one hero, with a new hook each time
  npm run make-video redo images     latest video again, from: ${STEPS.join(', ')}
  npm run make-video redo images sniper 3     only scene 3 of the latest Sniper video

A failed run continues where it stopped.`;

/** Runs a step only when its result file is missing, so nothing is paid for twice. */
async function step<T>(label: string, file: string, work: () => Promise<T>): Promise<T> {
  if (fs.existsSync(file)) {
    console.log(`✓ ${label} (already done)`);
    return readJson<T>(file);
  }
  const started = Date.now();
  const result = await work();
  writeJson(file, result);
  console.log(`✓ ${label} (${Math.round((Date.now() - started) / 1000)}s)`);
  return result;
}

/** Runs independent steps together. Waits for all, so a paid result is saved even if the other step fails. */
async function together<A, B>(a: Promise<A>, b: Promise<B>): Promise<[A, B]> {
  await Promise.allSettled([a, b]);
  return [await a, await b];
}

export async function makeVideo(job: Job): Promise<void> {
  const { dir, topic } = job;
  const at = (file: string) => path.join(dir, file);
  console.log(`\n${topic.hero}\n${dir}\n`);
  try {
    const earlier = listJobs().filter((j) => j.dir !== dir);
    const stats = fs.existsSync(STATS_FILE) ? readJson<Stats>(STATS_FILE) : {};
    const [profile, hook] = await together(
      step<HeroProfile>('Hero story and design', at('profile.json'), () => buildProfile(topic, dir)),
      step<Hook>('Hook contest', at('hook.json'), async () =>
        chooseHook(topic, await fetchLore(topic.heroId), channelMemory(earlier, stats), dir)
      )
    );
    console.log(`  "${hook.spoken}" (${hook.score}/10)`);
    const script = await step<VideoScript>('Script and lore check', at('script.json'), () => writeScript(topic, profile, hook, dir));
    const [alignment, imageProblems] = await together(
      step<Alignment>('Voice', at('voice.json'), () => recordVoice(script, at('voice.mp3'))),
      step<string[]>('Images and review', at('images.json'), () => makeImages(script, profile, dir))
    );
    const timeline = buildTimeline(script, alignment);
    const report = await step('Edit and final check', at('report.json'), async () => {
      await renderVideo(script, timeline, topic.hero, dir);
      const check = await checkVideo(dir, timeline, LENGTH);
      fs.copyFileSync(at(sceneImage(0)), at('thumbnail.jpg'));
      return { ...check, problems: [...imageProblems, ...check.problems], tempo: timeline.tempo };
    });
    fs.rmSync(at('error.json'), { force: true });
    console.log(`\n${script.title}\n${at('video.mp4')}\n${report.seconds.toFixed(1)}s, ${report.lufs} LUFS`);
    if (report.problems.length) console.log(`\nPlease look at:\n- ${report.problems.join('\n- ')}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    writeJson(at('error.json'), { count: failures(dir) + (isTemporary(message) ? 0 : 1), message });
    throw err;
  }
}

/** An unfinished video first, otherwise a new one for the next hero. */
export async function nextJob(query?: string): Promise<Job> {
  const jobs = listJobs();
  const unfinished = jobs.filter((j) => j.status === 'unfinished');
  if (!query && unfinished.length) return unfinished[0];

  const heroes = await fetchHeroes();
  const candidates = query ? [findHero(heroes, query)] : orderHeroes(
    heroes,
    jobs.filter((j) => j.status !== 'rejected').map((j) => j.topic),
    jobs.filter((j) => j.status === 'rejected').map((j) => j.topic)
  );
  const started = unfinished.find((j) => j.topic.heroId === candidates[0]?.id);
  if (started) return started;
  for (const hero of candidates) {
    if (hasEnoughLore(await fetchLore(hero.id))) return createJob({ heroId: hero.id, hero: hero.name, slug: hero.slug });
    console.log(`Skipping ${hero.name}: the official story is too short.`);
  }
  throw new Error('Every hero with enough official story already has a video.');
}

function redo(step: Step, query?: string, scene?: string): Job {
  const q = query?.toLowerCase() ?? '';
  const jobs = listJobs();
  const job = jobs.find((j) => j.name === q) ?? jobs.filter((j) => j.name.includes(q) || j.topic.hero.toLowerCase().includes(q)).at(-1);
  if (!STEPS.includes(step) || !job || (scene && (step !== 'images' || !fs.existsSync(path.join(job.dir, sceneImage(Number(scene) - 1)))))) {
    throw new Error(USAGE);
  }
  if (job.status === 'uploaded') throw new Error('That video is already uploaded. Make a new one instead.');
  const from = STEPS.indexOf(step);
  const files = fs.readdirSync(job.dir);
  const remove = (match: (f: string) => boolean) => files.filter(match).forEach((f) => fs.rmSync(path.join(job.dir, f), { force: true }));
  remove((f) => ['report.json', 'video.mp4', 'rejected.json', 'error.json'].includes(f));
  if (from === 0) remove((f) => f === 'hook.json');
  if (from <= 1) remove((f) => f === 'script.json');
  if (from <= 2) remove((f) => ['voice.mp3', 'voice.json'].includes(f));
  if (from <= 1 || step === 'images') {
    remove((f) => f === 'images.json' || (scene ? f === sceneImage(Number(scene) - 1) : /^scene-\d+\.jpg$/.test(f)));
  }
  return job;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === 'help') return console.log(USAGE);
  const unlock = lock();
  if (!unlock) throw new Error('Another video is being made right now. Try again when it is finished.');
  try {
    const job = args[0] === 'redo' ? redo(args[1] as Step, args[2], args[3]) : await nextJob(args.join(' ') || undefined);
    await makeVideo(job);
  } finally {
    unlock();
  }
}

if (/make-video\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((err) => {
    console.error(`\n${err instanceof Error ? err.message : err}`);
    process.exitCode = 1;
  });
}
