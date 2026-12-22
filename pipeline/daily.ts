import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { VIDEOS_DIR } from './config';
import { type Job, STATS_FILE, type Stats, isTemporary, listJobs, writeJson } from './jobs';
import { makeVideo, nextJob } from './make-video';
import { connect, fetchStats } from './youtube';

// Three videos fit the free daily image allowance (10,000 units) even when some scenes are redone.
const PLAN = { perRun: 3, daysAhead: 10, maxWaiting: 8 };

/** How many videos to make now: enough for a week, without piling up unreviewed ones. */
export function videosNeeded(jobs: Job[], now = Date.now()): number {
  const waiting = jobs.filter((j) => j.status === 'waiting').length;
  const scheduled = jobs.filter((j) => Date.parse(j.record.publishAt ?? '') > now).length;
  return Math.max(0, Math.min(PLAN.perRun, PLAN.daysAhead - waiting - scheduled, PLAN.maxWaiting - waiting));
}

function logToFile() {
  const file = path.join(VIDEOS_DIR, 'daily.log');
  for (const level of ['log', 'error'] as const) {
    const print = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      print(...args);
      fs.appendFileSync(file, `${args.join(' ')}\n`);
    };
  }
}

/** Only one run at a time. Returns the unlock function, or null when another run is active. */
function lock(): (() => void) | null {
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

function notify(message: string): Promise<void> {
  if (process.platform !== 'win32') return Promise.resolve();
  const script = `Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$n = New-Object System.Windows.Forms.NotifyIcon
$n.Icon = [System.Drawing.SystemIcons]::Information
$n.Visible = $true
$n.ShowBalloonTip(10000, 'Dota Mythos', $env:MYTHOS_MESSAGE, 'Info')
Start-Sleep 8
$n.Dispose()`;
  return new Promise((resolve) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', script], {
      env: { ...process.env, MYTHOS_MESSAGE: message },
      stdio: 'ignore',
      windowsHide: true,
    });
    child.on('error', () => resolve());
    child.on('close', () => resolve());
  });
}

async function updateStats() {
  const ids = listJobs().flatMap((j) => j.record.videoId ?? []);
  if (!ids.length) return;
  try {
    const stats: Stats = await fetchStats((await connect()).accessToken, ids);
    writeJson(STATS_FILE, stats);
  } catch (err) {
    console.log(`View counts not updated: ${err instanceof Error ? err.message : err}`);
  }
}

async function main() {
  fs.mkdirSync(VIDEOS_DIR, { recursive: true });
  const unlock = lock();
  if (!unlock) return console.log('Another run is still working.');
  logToFile();
  try {
    console.log(`\n===== ${new Date().toLocaleString('sv')} =====`);
    await updateStats();
    const errors: string[] = [];
    const count = videosNeeded(listJobs());
    for (let i = 0; i < count; i++) {
      try {
        await makeVideo(await nextJob());
      } catch (err) {
        errors.push(err instanceof Error ? err.message : String(err));
        console.error(`\n${errors.at(-1)}`);
        if (isTemporary(errors.at(-1)!)) {
          console.log('Stopped for now. The next run continues this video.');
          break;
        }
      }
    }
    const jobs = listJobs();
    const waiting = jobs.filter((j) => j.status === 'waiting').length;
    const scheduled = jobs.filter((j) => Date.parse(j.record.publishAt ?? '') > Date.now()).length;
    const summary = `${scheduled} scheduled, ${waiting} waiting for you.${waiting ? ' Run: npm run review' : ''}`;
    console.log(`\n${summary}`);
    if (errors.length) process.exitCode = 1;
    await notify(errors.length ? `A video failed: ${errors[0].slice(0, 120)}\n${summary}` : summary);
  } finally {
    unlock();
  }
}

if (/daily\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}
