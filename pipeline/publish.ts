import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { VIDEOS_DIR } from './config';
import type { VideoScript } from './types';
import { type Visibility, buildMetadata, connect, isUploaded, login, readRecord, uploadVideo } from './youtube';

const USAGE = `Usage:
  npm run youtube login                      sign in once
  npm run youtube list                       finished videos and their upload status
  npm run youtube upload <video>             upload as private
  npm run youtube upload <video> unlisted
  npm run youtube upload <video> public
  npm run youtube upload <video> at 2026-12-24T16:30Z    publish at that time

<video> is a folder name in videos/, or a part of it. Every upload asks for your approval first.`;

function finishedVideos(): string[] {
  if (!fs.existsSync(VIDEOS_DIR)) return [];
  return fs.readdirSync(VIDEOS_DIR).filter((n) =>
    ['report.json', 'video.mp4', 'script.json'].every((f) => fs.existsSync(path.join(VIDEOS_DIR, n, f)))
  );
}

// Plain words, not --options: PowerShell drops those before npm passes them on.
export function parseVisibility(flags: string[], now = Date.now()): Visibility {
  if (!flags.length) return { privacy: 'private' };
  if (flags.length === 1 && flags[0] === 'private') return { privacy: 'private' };
  if (flags.length === 1 && flags[0] === 'unlisted') return { privacy: 'unlisted' };
  if (flags.length === 1 && flags[0] === 'public') return { privacy: 'public' };
  if (flags.length === 2 && flags[0] === 'at') {
    const time = /T.*(Z|[+-]\d\d:\d\d)$/.test(flags[1]) ? Date.parse(flags[1]) : NaN;
    if (Number.isNaN(time)) throw new Error('Write the time with its zone, for example 2026-12-24T16:30Z.');
    // YouTube publishes at once when the time has passed.
    if (time < now + 10 * 60_000) throw new Error('The publish time must be at least 10 minutes from now.');
    return { privacy: 'private', publishAt: new Date(time).toISOString() };
  }
  throw new Error(USAGE);
}

async function upload(name: string | undefined, flags: string[]) {
  if (!name) throw new Error(USAGE);
  const visibility = parseVisibility(flags);
  const all = finishedVideos();
  const matches = all.includes(name) ? [name] : all.filter((n) => n.includes(name));
  if (matches.length !== 1) {
    throw new Error(`${matches.length ? 'Several videos match' : 'No finished video matches'} "${name}":\n${(matches.length ? matches : all).join('\n')}`);
  }
  const dir = path.join(VIDEOS_DIR, matches[0]);
  const existing = readRecord(dir);
  if (isUploaded(existing)) throw new Error('This video is already uploaded.');

  const script = JSON.parse(fs.readFileSync(path.join(dir, 'script.json'), 'utf8')) as VideoScript;
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8')) as { seconds: number; problems: string[] };
  const metadata = buildMetadata(script, visibility);
  const { accessToken, channel } = await connect();

  console.log(`
Channel:      ${channel.title}
Video:        ${path.join(dir, 'video.mp4')} (${report.seconds.toFixed(1)}s)
Title:        ${metadata.snippet.title}
Description:  ${metadata.snippet.description.replace(/\n/g, '\n              ')}
Tags:         ${metadata.snippet.tags.join(', ')}
Visibility:   ${visibility.publishAt ? `private, then PUBLIC at ${new Date(visibility.publishAt).toLocaleString()} (this PC's time)` : visibility.privacy.toUpperCase()}`);
  if (report.problems.length) console.log(`Problems:     ${report.problems.join('\n              ')}`);

  if (!process.stdin.isTTY) throw new Error('Approval is needed: run this command yourself in a terminal.');
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question('\nUpload this video? Type yes: ');
  prompt.close();
  if (answer.trim().toLowerCase() !== 'yes') return console.log('Not uploaded.');

  const record = await uploadVideo(dir, metadata, accessToken);
  console.log(`\nUploaded: https://youtu.be/${record.videoId} (${record.privacy})`);
  if (record.privacy && record.privacy !== visibility.privacy) {
    console.log(`YouTube set it to ${record.privacy}, not ${visibility.privacy}. Check it in YouTube Studio.`);
  }
  console.log(`\nComment to post and pin yourself (the API cannot pin):\n${script.pinnedComment}`);
}

async function main() {
  const [command, name, ...flags] = process.argv.slice(2);
  if (command === 'login') {
    const channel = await login();
    console.log(`Signed in to channel: ${channel.title}\nIf this is the wrong channel, run login again and choose another.`);
  } else if (command === 'list') {
    for (const n of finishedVideos()) {
      const r = readRecord(path.join(VIDEOS_DIR, n));
      console.log(`${n}  ${r.videoId ? `https://youtu.be/${r.videoId} (${r.privacy})` : r.byHand ? 'uploaded by hand' : r.session ? 'upload unfinished' : 'not uploaded'}`);
    }
  } else if (command === 'upload') {
    await upload(name, flags);
  } else {
    console.log(USAGE);
  }
}

if (process.argv[1] && /publish\.ts$/.test(process.argv[1])) {
  main().catch((err) => {
    console.error(`\n${err instanceof Error ? err.message : err}`);
    process.exitCode = 1;
  });
}
