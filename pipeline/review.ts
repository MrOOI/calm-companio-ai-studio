import { spawn } from 'node:child_process';
import path from 'node:path';
import readline from 'node:readline/promises';
import { type Job, listJobs, readJson, writeJson } from './jobs';
import type { VideoScript } from './types';
import { buildMetadata, connect, markUploadedByHand, uploadVideo } from './youtube';

const SLOT_UTC = { hour: 16, minute: 30 }; // The channel's daily time.

/** The first daily slot, at least an hour away, that has no video yet. */
export function nextSlot(taken: string[], now = Date.now()): string {
  const days = new Set(taken.map((t) => new Date(t).toISOString().slice(0, 10)));
  const slot = new Date(now);
  slot.setUTCHours(SLOT_UTC.hour, SLOT_UTC.minute, 0, 0);
  while (slot.getTime() < now + 3600_000 || days.has(slot.toISOString().slice(0, 10))) slot.setUTCDate(slot.getUTCDate() + 1);
  return slot.toISOString();
}

/** Moves scheduled videos forward so that no day in between is empty. Never moves one to a later day. */
export function closeGaps(scheduled: Array<{ name: string; publishAt: string }>, now = Date.now()): Array<{ name: string; publishAt: string }> {
  const taken: string[] = [];
  return [...scheduled]
    .sort((a, b) => Date.parse(a.publishAt) - Date.parse(b.publishAt))
    .flatMap(({ name, publishAt }) => {
      const free = nextSlot(taken, now);
      const best = Date.parse(free) < Date.parse(publishAt) ? free : publishAt;
      taken.push(best);
      return best === publishAt ? [] : [{ name, publishAt: best }];
    });
}

function openVideo(file: string) {
  const [command, args] =
    process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', file]]
    : process.platform === 'darwin' ? ['open', [file]]
    : ['xdg-open', [file]];
  spawn(command as string, args as string[], { stdio: 'ignore' }).on('error', () => console.log(`Open it yourself: ${file}`));
}

async function reviewOne(job: Job, ask: (q: string) => Promise<string>, login: Awaited<ReturnType<typeof connect>>) {
  const script = readJson<VideoScript>(path.join(job.dir, 'script.json'));
  const report = readJson<{ seconds: number; problems: string[] }>(path.join(job.dir, 'report.json'));
  const slot = nextSlot(listJobs().flatMap((j) => j.record.publishAt ?? []));
  console.log(`\n──── ${job.topic.hero} (${report.seconds.toFixed(0)}s) ────
Title:   ${script.title}
Story:   ${script.scenes.map((s) => s.narration).join(' ')}
Goes to: ${login.channel.title}, PUBLIC on ${new Date(slot).toLocaleString('sv').slice(0, 16)} (this PC's time)`);
  if (report.problems.length) console.log(`Check:   ${report.problems.join('\n         ')}`);
  openVideo(path.join(job.dir, 'video.mp4'));

  for (;;) {
    const answer = (await ask('\nyes = schedule it, no = reject, later = skip, done = I uploaded it myself: ')).trim().toLowerCase();
    if (answer === 'later') return;
    if (answer === 'done') return markUploadedByHand(job.dir);
    if (answer === 'no') {
      const reason = (await ask('Why? This teaches the next videos: ')).trim();
      return writeJson(path.join(job.dir, 'rejected.json'), { reason, at: new Date().toISOString() });
    }
    if (answer === 'yes') {
      const record = await uploadVideo(job.dir, buildMetadata(script, { privacy: 'private', publishAt: slot }), login.accessToken);
      console.log(`Scheduled: https://youtu.be/${record.videoId}\nPin this comment after it goes live: ${script.pinnedComment}`);
      if (!record.publishAt) console.log('YouTube did not confirm the publish time. Check it in YouTube Studio.');
      return;
    }
  }
}

async function main() {
  const waiting = listJobs().filter((j) => j.status === 'waiting');
  if (!waiting.length) return console.log('Nothing to review.');
  if (!process.stdin.isTTY) throw new Error('Run this yourself in a terminal: your approval is needed.');
  const login = await connect();
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (const job of waiting) await reviewOne(job, (q) => prompt.question(q), login);
  } finally {
    prompt.close();
  }
  const scheduled = listJobs().filter((j) => Date.parse(j.record.publishAt ?? '') > Date.now()).length;
  console.log(`\nDone. ${scheduled} video(s) scheduled.`);
}

if (/review\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((err) => {
    console.error(`\n${err instanceof Error ? err.message : err}`);
    process.exitCode = 1;
  });
}
