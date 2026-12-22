import fs from 'node:fs';
import path from 'node:path';
import { VIDEOS_DIR } from './config';
import type { ChannelMemory, Hook, Topic, VideoScript } from './types';
import { isUploaded, readRecord, type UploadRecord } from './youtube';

/** failed: gave up after several tries. waiting: finished, needs the owner's decision. */
export type JobStatus = 'unfinished' | 'failed' | 'waiting' | 'rejected' | 'uploaded';
export interface Job { dir: string; name: string; topic: Topic; status: JobStatus; record: UploadRecord }

const MAX_FAILURES = 3;

export const readJson = <T>(file: string) => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
export const writeJson = (file: string, data: unknown) => fs.writeFileSync(file, JSON.stringify(data, null, 2));
const readIfExists = <T>(file: string) => (fs.existsSync(file) ? readJson<T>(file) : null);

/** A used-up allowance or an expired sign-in: the video is fine and can continue later. */
export const isTemporary = (message: string) =>
  /neurons|\b4006\b|\b429\b|quota_exceeded|(usage|session|weekly|rate|hour) limit|limit reached|hit your .*limit|auth login|not logged in|\/login|oauth|\b401\b|fetch failed/i.test(message);

export const failures = (dir: string) => readIfExists<{ count: number }>(path.join(dir, 'error.json'))?.count ?? 0;

function statusOf(dir: string, record: UploadRecord): JobStatus {
  const has = (f: string) => fs.existsSync(path.join(dir, f));
  if (isUploaded(record)) return 'uploaded';
  if (has('rejected.json')) return 'rejected';
  if (has('report.json')) return 'waiting';
  return failures(dir) >= MAX_FAILURES ? 'failed' : 'unfinished';
}

/** All videos, oldest first. */
export function listJobs(root = VIDEOS_DIR): Job[] {
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root)
    .filter((name) => fs.existsSync(path.join(root, name, 'topic.json')))
    .map((name) => {
      const dir = path.join(root, name);
      const record = readRecord(dir);
      return { dir, name, topic: readJson<Topic>(path.join(dir, 'topic.json')), status: statusOf(dir, record), record };
    })
    .sort((a, b) => a.topic.createdAt.localeCompare(b.topic.createdAt));
}

export function createJob(topic: Omit<Topic, 'createdAt'>): Job {
  const createdAt = new Date().toISOString();
  const base = `${createdAt.slice(0, 10)}-${topic.slug.replace(/_/g, '-')}`;
  let name = base;
  for (let n = 2; fs.existsSync(path.join(VIDEOS_DIR, name)); n++) name = `${base}-${n}`;
  const dir = path.join(VIDEOS_DIR, name);
  fs.mkdirSync(dir, { recursive: true });
  const full = { ...topic, createdAt };
  writeJson(path.join(dir, 'topic.json'), full);
  return { dir, name, topic: full, status: 'unfinished', record: {} };
}

export const STATS_FILE = path.join(VIDEOS_DIR, 'stats.json');
export type Stats = Record<string, { views: number; likes: number; publishedAt: string }>;

/** What the hook writer should know about earlier videos. */
export function channelMemory(jobs: Job[], stats: Stats, now = Date.now()): ChannelMemory {
  const described = jobs.flatMap((job) => {
    const script = readIfExists<VideoScript>(path.join(job.dir, 'script.json'));
    const hook = readIfExists<Hook>(path.join(job.dir, 'hook.json'));
    return script ? [{ job, text: `${job.topic.hero}: "${script.scenes[0].narration}" (${hook?.style ?? 'no style'})` }] : [];
  });
  // Views settle after about two days, and a handful of videos proves nothing.
  const measured = described.flatMap(({ job, text }) => {
    const s = job.record.videoId ? stats[job.record.videoId] : undefined;
    return s && now - Date.parse(s.publishedAt) > 48 * 3600_000 ? [{ views: s.views, line: `${s.views} views: ${text}` }] : [];
  });
  measured.sort((a, b) => b.views - a.views);
  const results = measured.length < 8 ? [] : measured.length <= 12 ? measured : [...measured.slice(0, 6), ...measured.slice(-6)];
  return {
    recent: described.slice(-10).map((d) => d.text),
    results: results.map((r) => r.line),
    rejections: jobs
      .flatMap((j) => readIfExists<{ reason: string }>(path.join(j.dir, 'rejected.json'))?.reason || [])
      .slice(-10),
  };
}

/** Only one run at a time. Returns the unlock function, or null when another run is active. */
export function lock(): (() => void) | null {
  const file = path.join(VIDEOS_DIR, 'daily.lock');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
      return () => fs.rmSync(file, { force: true });
    } catch {
      try {
        process.kill(Number(fs.readFileSync(file, 'utf8')), 0);
        return null;
      } catch {
        fs.rmSync(file, { force: true }); // Left by a run that was cut off.
      }
    }
  }
  return null;
}
