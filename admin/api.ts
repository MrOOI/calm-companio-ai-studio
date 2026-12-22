import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { applyChannel, previewChannel, type Preview } from '../pipeline/channel';
import { runChecks } from '../pipeline/check';
import { VIDEOS_DIR } from '../pipeline/config';
import { fetchHeroes, orderHeroes } from '../pipeline/heroes';
import { type Job, listJobs, readJson, writeJson } from '../pipeline/jobs';
import { closeGaps, nextSlot } from '../pipeline/review';
import { type Analytics, fetchAnalytics, fetchOverview, type Overview, readHistory, saveHistory } from '../pipeline/stats';
import type { Hook, VideoScript } from '../pipeline/types';
import { buildMetadata, changeVisibility, connect, deleteFromYouTube, uploadVideo } from '../pipeline/youtube';
import { Runner } from './runner';

/** Everything that reaches the outside world, so tests can replace it. */
const live = { connect, uploadVideo, changeVisibility, deleteFromYouTube, fetchOverview, fetchAnalytics };
export type Live = typeof live;

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const MEDIA = /^(video\.mp4|voice\.mp3|thumbnail\.jpg|scene-\d\d\.jpg)$/;
const STEPS = ['hook', 'script', 'voice', 'images', 'render'];

const readIf = <T>(file: string) => (fs.existsSync(file) ? readJson<T>(file) : null);

function describe(job: Job) {
  const at = (f: string) => path.join(job.dir, f);
  const script = readIf<VideoScript>(at('script.json'));
  const hook = readIf<Hook>(at('hook.json'));
  let upload: { title: string; description: string; tags: string[] } | null = null;
  if (script) {
    try {
      upload = buildMetadata(script, { privacy: 'private' }).snippet;
    } catch {
      upload = { title: script.title, description: script.description, tags: script.tags };
    }
  }
  return {
    name: job.name,
    hero: job.topic.hero,
    createdAt: job.topic.createdAt,
    status: job.status,
    videoId: job.record.videoId ?? null,
    publishAt: job.record.publishAt ?? null,
    text: script && { title: script.title, description: script.description, tags: script.tags, pinnedComment: script.pinnedComment },
    upload: upload && { title: upload.title, description: upload.description, tags: upload.tags },
    hook: hook && { spoken: hook.spoken, score: hook.score, why: hook.why, style: hook.style },
    scenes: script?.scenes.map((s) => s.narration) ?? [],
    images: fs.readdirSync(job.dir).filter((f) => /^scene-\d\d\.jpg$/.test(f)).length,
    report: readIf<{ seconds: number; lufs: number; problems: string[] }>(at('report.json')),
    error: job.status === 'unfinished' || job.status === 'failed' ? (readIf<{ message: string }>(at('error.json'))?.message ?? null) : null,
    rejected: readIf<{ reason: string }>(at('rejected.json'))?.reason ?? null,
    hasVideo: fs.existsSync(at('video.mp4')),
    /** Changes when the picture or video is remade, so the browser never shows an old one. */
    version: Math.round(fs.statSync(job.dir).mtimeMs),
  };
}

function dailyTask(): Promise<{ on: boolean; next: string | null }> {
  if (process.platform !== 'win32') return Promise.resolve({ on: false, next: null });
  const command = `$t = Get-ScheduledTask -TaskName 'Dota Mythos daily video' -ErrorAction SilentlyContinue
if ($t -and $t.State -ne 'Disabled') { ($t | Get-ScheduledTaskInfo).NextRunTime.ToUniversalTime().ToString('o') } else { 'off' }`;
  return new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { windowsHide: true, timeout: 20_000 }, (err, out) => {
      const next = out?.trim();
      resolve(err || !next || next === 'off' ? { on: false, next: null } : { on: true, next });
    });
  });
}

/** Remembers a slow answer for a while. */
function cached<T>(ms: number, load: () => Promise<T>) {
  let value: Promise<T> | null = null;
  let at = 0;
  return (fresh = false) => {
    if (fresh || !value || Date.now() - at > ms) {
      at = Date.now();
      value = load();
      value.catch(() => (value = null));
    }
    return value;
  };
}

function analyticsProblem(message: string) {
  const link = message.match(/https:\/\/console\.developers\.google\.com\/\S+?project=\d+/)?.[0];
  if (link) return { kind: 'disabled', link };
  if (/insufficient|scope/i.test(message)) return { kind: 'sign-in' };
  return { kind: 'error', message };
}

export function createApi({ root = VIDEOS_DIR, port, runner = new Runner(), youtube = live }: { root?: string; port: number; runner?: Runner; youtube?: Live }) {
  const api = express();
  const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
  api.disable('x-powered-by');

  // Only this PC reaches the port. These rules also stop other websites open in the same browser.
  api.use((req, res, next) => {
    if (!hosts.has(req.headers.host ?? '')) return void res.status(403).json({ error: 'Open the panel at localhost.' });
    if (req.method !== 'GET' && (req.headers['x-panel'] !== '1' || (req.headers.origin && !hosts.has(req.headers.origin.replace(/^http:\/\//, ''))))) {
      return void res.status(403).json({ error: 'This action must come from the panel.' });
    }
    next();
  });
  api.use(express.json({ limit: '100kb' }));

  const working = new Set<string>();
  const route = (work: (req: Request) => Promise<unknown> | unknown) => async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json((await work(req)) ?? { ok: true });
    } catch (err) {
      next(err);
    }
  };
  /** One change at a time: two quick clicks must never publish twice or book the same day. */
  const change = (work: (req: Request) => Promise<unknown> | unknown) =>
    route(async (req) => {
      if (working.size) throw fail(409, 'The previous action is still running.');
      working.add('change');
      try {
        return await work(req);
      } finally {
        working.clear();
      }
    });
  const findJob = (name: string) => {
    const job = listJobs(root).find((j) => j.name === name);
    if (!job) throw fail(404, 'That video does not exist.');
    return job;
  };
  const jobInRequest = (req: Request, ...allowed: Job['status'][]) => {
    const job = findJob(req.params.name);
    if (!allowed.includes(job.status)) throw fail(409, `This video is now "${job.status}". Reload the page.`);
    return job;
  };
  const upcoming = () => listJobs(root).filter((j) => Date.parse(j.record.publishAt ?? '') > Date.now());
  const slot = () => nextSlot(upcoming().map((j) => j.record.publishAt!));

  const task = cached(60_000, dailyTask);
  const heroes = cached(3600_000, fetchHeroes);
  const overview = cached(5 * 60_000, async () => {
    const { accessToken, scopes } = await youtube.connect();
    const [channel, analytics] = await Promise.all([
      youtube.fetchOverview(accessToken),
      youtube.fetchAnalytics(accessToken).then(
        (data): { data: Analytics | null; problem: unknown } => ({ data, problem: null }),
        (err: Error) => ({ data: null, problem: analyticsProblem(err.message) })
      ),
    ]);
    return { channel: channel as Overview, analytics, scopes, history: saveHistory(channel, path.join(root, 'stats-history.json')), at: new Date().toISOString() };
  });

  // ---------- Reading ----------
  api.get('/api/state', route(async () => ({
    jobs: listJobs(root).map(describe).reverse(),
    nextSlot: slot(),
    run: runner.state && { ...runner.state, log: undefined },
    otherRun: !runner.busy && lockedByOther(root),
    daily: await task(),
  })));
  api.get('/api/log', route(() => ({
    run: runner.state,
    daily: fs.existsSync(path.join(root, 'daily.log')) ? fs.readFileSync(path.join(root, 'daily.log'), 'utf8').split('\n').slice(-150) : [],
  })));
  api.get('/api/overview', route(async (req) => {
    try {
      return await overview(req.query.fresh === '1');
    } catch (err) {
      return { channel: null, error: err instanceof Error ? err.message : String(err), history: readHistory(path.join(root, 'stats-history.json')) };
    }
  }));
  api.get('/api/heroes', route(async () => {
    const all = await heroes();
    const jobs = listJobs(root);
    const topics = (rejected: boolean) => jobs.filter((j) => (j.status === 'rejected') === rejected).map((j) => j.topic);
    const next = orderHeroes(all, topics(false), topics(true)).map((h) => h.id);
    return all
      .map((h) => ({ name: h.name, slug: h.slug, popularity: h.popularity, place: next.indexOf(h.id) + 1 }))
      .sort((a, b) => (a.place || 999) - (b.place || 999));
  }));
  api.get('/api/checks', route(() => runChecks()));
  api.get('/media/:name/:file', (req, res, next) => {
    try {
      if (!MEDIA.test(req.params.file)) throw fail(404, 'Not found');
      const file = path.join(findJob(req.params.name).dir, req.params.file);
      if (!fs.existsSync(file)) throw fail(404, 'Not found');
      res.sendFile(file, { headers: { 'Cache-Control': 'no-cache' } });
    } catch (err) {
      next(err);
    }
  });

  // ---------- Review ----------
  api.post('/api/jobs/:name/text', change((req) => {
    const job = jobInRequest(req, 'waiting', 'rejected');
    const { title, description, pinnedComment, tags } = req.body as Record<string, unknown>;
    if (![title, description, pinnedComment].every((t) => typeof t === 'string' && t.trim()) || !Array.isArray(tags) || !tags.every((t) => typeof t === 'string')) {
      throw fail(400, 'Title, description and comment must not be empty.');
    }
    const file = path.join(job.dir, 'script.json');
    const script = { ...readJson<VideoScript>(file), title, description, pinnedComment, tags } as VideoScript;
    try {
      buildMetadata(script, { privacy: 'private' });
    } catch {
      throw fail(400, 'The title must have 1-100 characters.');
    }
    writeJson(file, script);
  }));
  api.post('/api/jobs/:name/approve', change(async (req) => {
    const job = jobInRequest(req, 'waiting');
    const { when } = req.body as { when?: string };
    // The page sends the time it showed. If that changed meanwhile, the owner must see the new one first.
    if (when !== 'now' && when !== slot()) throw fail(409, 'The free day has changed. Check the new date and approve again.');
    const { accessToken } = await youtube.connect();
    const script = readJson<VideoScript>(path.join(job.dir, 'script.json'));
    await youtube.uploadVideo(job.dir, buildMetadata(script, when === 'now' ? { privacy: 'public' } : { privacy: 'private', publishAt: when }), accessToken);
    overview(true).catch(() => {});
  }));
  api.post('/api/jobs/:name/reject', change((req) => {
    const job = jobInRequest(req, 'waiting');
    writeJson(path.join(job.dir, 'rejected.json'), { reason: String(req.body.reason ?? '').trim().slice(0, 500), at: new Date().toISOString() });
  }));
  api.post('/api/jobs/:name/restore', change((req) => {
    fs.rmSync(path.join(jobInRequest(req, 'rejected').dir, 'rejected.json'));
  }));

  // ---------- Schedule ----------
  const scheduledJob = (req: Request) => {
    const job = jobInRequest(req, 'uploaded');
    if (!upcoming().some((j) => j.name === job.name)) throw fail(409, 'This video is not waiting to be published.');
    return job;
  };
  api.post('/api/jobs/:name/move', change(async (req) => {
    const job = scheduledJob(req);
    const day = String(req.body.day);
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw fail(400, 'Choose a day.');
    const publishAt = `${day}T16:30:00.000Z`;
    if (!(Date.parse(publishAt) > Date.now() + 10 * 60_000)) throw fail(400, 'That time has already passed. Choose a later day.');
    const other = upcoming().find((j) => j.name !== job.name && new Date(j.record.publishAt!).toISOString().startsWith(day));
    const { accessToken } = await youtube.connect();
    await youtube.changeVisibility(job.dir, { privacy: 'private', publishAt }, accessToken);
    if (other) await youtube.changeVisibility(other.dir, { privacy: 'private', publishAt: job.record.publishAt }, accessToken);
    overview(true).catch(() => {});
    return { swappedWith: other?.topic.hero ?? null };
  }));
  api.post('/api/jobs/:name/publish', change(async (req) => {
    const job = scheduledJob(req);
    await youtube.changeVisibility(job.dir, { privacy: 'public' }, (await youtube.connect()).accessToken);
    overview(true).catch(() => {});
  }));
  api.post('/api/jobs/:name/delete', change(async (req) => {
    const job = jobInRequest(req, 'uploaded');
    if (!job.record.videoId) throw fail(409, 'This video was uploaded by hand. Delete it in YouTube Studio.');
    if (req.body.confirm !== job.topic.hero) throw fail(400, 'Type the hero name to confirm.');
    await youtube.deleteFromYouTube(job.dir, (await youtube.connect()).accessToken);
    writeJson(path.join(job.dir, 'rejected.json'), { reason: '', note: 'Deleted from YouTube in the panel.', at: new Date().toISOString() });
    overview(true).catch(() => {});
  }));
  const gaps = () => closeGaps(upcoming().map((j) => ({ name: j.name, publishAt: j.record.publishAt! })));
  api.get('/api/gaps', route(() => gaps()));
  api.post('/api/gaps', change(async () => {
    const { accessToken } = await youtube.connect();
    for (const { name, publishAt } of gaps()) await youtube.changeVisibility(findJob(name).dir, { privacy: 'private', publishAt }, accessToken);
    overview(true).catch(() => {});
  }));

  // ---------- Channel page ----------
  let preview: Preview | null = null;
  api.get('/api/channel', route(async () => {
    preview = await previewChannel();
    const { title, changes, banner, canApply } = preview;
    return { title, banner, canApply, changes: changes.map(({ label, lines }) => ({ label, lines })) };
  }));
  api.post('/api/channel', change(async () => {
    if (!preview) throw fail(409, 'Look at the changes first.');
    const approved = preview;
    preview = null;
    const log: string[] = [];
    return { ok: await applyChannel(approved, (line) => log.push(line)), log };
  }));

  // ---------- Making videos ----------
  api.post('/api/run', route(async (req) => {
    const { kind, hero, job, step, scene } = req.body as Record<string, unknown>;
    if (kind !== 'login' && kind !== 'schedule' && lockedByOther(root) && !runner.busy) throw fail(409, 'The daily job is making videos right now.');
    if (kind === 'daily') runner.start('Daily job', 'daily.ts');
    else if (kind === 'login') runner.start('Signing in to YouTube', 'publish.ts', ['login']);
    else if (kind === 'schedule') runner.setSchedule(req.body.on === true);
    else if (kind === 'make') {
      const chosen = hero ? (await heroes()).find((h) => h.slug === hero) : undefined;
      if (hero && !chosen) throw fail(400, 'Unknown hero.');
      runner.start(chosen ? `Making a video: ${chosen.name}` : 'Making the next video', 'make-video.ts', chosen ? [chosen.slug] : []);
    } else if (kind === 'redo') {
      const target = findJob(String(job));
      if (target.status === 'uploaded') throw fail(409, 'That video is already uploaded.');
      if (!STEPS.includes(String(step)) || (scene !== undefined && !(Number.isInteger(scene) && Number(scene) > 0))) throw fail(400, 'Unknown step.');
      runner.start(`${target.topic.hero}: remaking ${scene ? `scene ${scene}` : step}`, 'make-video.ts', ['redo', String(step), target.name, ...(scene ? [String(scene)] : [])]);
    } else throw fail(400, 'Unknown action.');
    setTimeout(() => void task(true), kind === 'schedule' ? 4000 : 0);
  }));
  api.post('/api/stop', route(() => runner.stop()));

  api.use('/api', (_req, _res, next) => next(fail(404, 'Not found')));
  api.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    if (!err.status) console.error(err.message);
    res.status(err.status ?? 500).json({ error: err.message });
  });
  return api;
}

function lockedByOther(root: string): boolean {
  try {
    process.kill(Number(fs.readFileSync(path.join(root, 'daily.lock'), 'utf8')), 0);
    return true;
  } catch {
    return false;
  }
}
