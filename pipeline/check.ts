import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, VOICE, requireEnv } from './config';
import { listJobs } from './jobs';
import { MANAGE_SCOPE, TOKEN_FILE, connect } from './youtube';

/** Shows whether this PC is ready to make and upload videos. Changes nothing and costs nothing. */

type Result = { ok: boolean; text: string; fix?: string };
const DAY = 24 * 3600_000;

function output(command: string): Promise<string> {
  return new Promise((resolve, reject) => {
    // Fixed command strings only.
    const child = spawn(command, { shell: true, timeout: 40_000, windowsHide: true });
    let out = '';
    child.stdout.on('data', (d: Buffer) => (out += d));
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`exit ${code}`))));
  });
}

async function getJson(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`the service answered ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}

const checks: Record<string, { fix: string; run: () => Promise<Result | string> }> = {
  'Node.js': {
    fix: 'Install Node.js 22 or newer: https://nodejs.org',
    run: async () => ({ ok: Number(process.versions.node.split('.')[0]) >= 22, text: process.versions.node }),
  },
  FFmpeg: {
    fix: 'Install FFmpeg with subtitle support. Windows: choco install ffmpeg',
    run: async () => {
      const [version, filters] = await Promise.all([output('ffmpeg -version'), output('ffmpeg -hide_banner -filters'), output('ffprobe -version')]);
      return { ok: / subtitles /.test(filters), text: version.split(' ')[2] };
    },
  },
  Claude: {
    fix: 'Install it with: npm install -g @anthropic-ai/claude-code   Then run: claude auth login',
    run: async () => {
      const status = JSON.parse(await output('claude auth status')) as { loggedIn: boolean; email?: string; loginExpiresAt?: string };
      const days = status.loginExpiresAt ? Math.floor((Date.parse(status.loginExpiresAt) - Date.now()) / DAY) : null;
      return {
        ok: status.loggedIn && (days === null || days >= 3),
        text: `${status.email ?? 'signed in'}${days === null ? '' : `, sign-in ends in ${days} days or sooner`}`,
        fix: 'Run: claude auth login',
      };
    },
  },
  ElevenLabs: {
    fix: 'Check ELEVENLABS_API_KEY in .env',
    run: async () => {
      const headers = { 'xi-api-key': requireEnv('ELEVENLABS_API_KEY') };
      const [plan, voice] = await Promise.all([
        getJson('https://api.elevenlabs.io/v1/user/subscription', headers),
        getJson(`https://api.elevenlabs.io/v1/voices/${VOICE.id}`, headers).catch(() => null),
      ]);
      const left = Number(plan.character_limit) - Number(plan.character_count);
      return {
        ok: left > 1000 && voice !== null,
        text: `${left} credits left, voice ${voice ? `"${voice.name}"` : 'not found in this account'}`,
        fix: voice ? 'Wait for the monthly reset or upgrade the plan' : 'Choose a voice from this account in pipeline/config.ts',
      };
    },
  },
  Cloudflare: {
    fix: 'Check CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env',
    run: async () => {
      await getJson(
        `https://api.cloudflare.com/client/v4/accounts/${requireEnv('CLOUDFLARE_ACCOUNT_ID')}/ai/models/search?search=flux-2-klein`,
        { Authorization: `Bearer ${requireEnv('CLOUDFLARE_API_TOKEN')}` }
      );
      return 'connected';
    },
  },
  YouTube: {
    fix: 'Run: npm run youtube login',
    run: async () => {
      const { channel, scopes } = await connect();
      const days = Math.floor((Date.now() - fs.statSync(TOKEN_FILE).mtimeMs) / DAY);
      return { ok: scopes.includes(MANAGE_SCOPE), text: `${channel.title}, signed in ${days} days ago (Google may end it after 7)` };
    },
  },
  'Video history': {
    fix: 'Copy the videos folder from the old PC, or heroes that are already published will be made again',
    run: async () => {
      const jobs = listJobs();
      const count = (s: string) => jobs.filter((j) => j.status === s).length;
      const scheduled = jobs.filter((j) => Date.parse(j.record.publishAt ?? '') > Date.now()).length;
      return { ok: jobs.length > 0, text: `${jobs.length} videos: ${count('uploaded')} uploaded (${scheduled} still to go public), ${count('waiting')} to review` };
    },
  },
  'Daily schedule': {
    fix: 'Run: npm run schedule   (on one PC only)',
    run: async () => {
      if (process.platform !== 'win32') return 'Windows only: use cron to run "npm run daily"';
      const xml = await output('schtasks /Query /TN "Dota Mythos daily video" /XML');
      const dir = xml.match(/<WorkingDirectory>(.*?)<\/WorkingDirectory>/)?.[1] ?? '';
      const here = path.resolve(dir).toLowerCase() === ROOT.toLowerCase();
      return { ok: here && !/<Enabled>false</.test(xml), text: here ? 'on' : `points to another folder: ${dir}` };
    },
  },
};

export type CheckResult = { name: string; ok: boolean; text: string; fix: string };

export const runChecks = (): Promise<CheckResult[]> =>
  Promise.all(
    Object.entries(checks).map(async ([name, { fix, run }]) => {
      try {
        const r = await run();
        return typeof r === 'string' ? { name, ok: true, text: r, fix } : { name, ok: r.ok, text: r.text, fix: r.fix ?? fix };
      } catch (err) {
        return { name, ok: false, text: err instanceof Error ? err.message : String(err), fix };
      }
    })
  );

if (/check\.ts$/.test(process.argv[1] ?? '')) {
  const results = await runChecks();
  for (const r of results) console.log(`${r.ok ? '✓' : '✗'} ${r.name.padEnd(15)} ${r.text}${r.ok ? '' : `\n    → ${r.fix}`}`);
  const bad = results.filter((r) => !r.ok).length;
  console.log(bad ? `\n${bad} thing(s) to fix.` : '\nReady.');
  process.exitCode = bad ? 1 : 0;
}
