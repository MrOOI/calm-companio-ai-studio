import { execFile, spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { ROOT } from '../pipeline/config';

export interface RunState { label: string; running: boolean; startedAt: string; ok: boolean | null; log: string[] }

/** Runs one pipeline command at a time, exactly as the terminal would, and keeps its output. */
export class Runner {
  state: RunState | null = null;
  private child: ChildProcess | null = null;
  private stopped = false;

  get busy() {
    return this.child !== null;
  }

  start(label: string, script: string, args: string[] = []) {
    this.launch(label, process.execPath, ['--import', 'tsx', path.join('pipeline', script), ...args]);
  }

  setSchedule(on: boolean) {
    this.launch(on ? 'Turning the daily job on' : 'Turning the daily job off', 'powershell.exe', [
      '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join('pipeline', 'schedule.ps1'), ...(on ? [] : ['off']),
    ]);
  }

  private launch(label: string, command: string, args: string[]) {
    if (this.busy) throw Object.assign(new Error(`Still working on: ${this.state?.label}`), { status: 409 });
    const state: RunState = { label, running: true, startedAt: new Date().toISOString(), ok: null, log: [] };
    this.state = state;
    this.stopped = false;
    // No shell: arguments from the page can never become a command.
    const child = spawn(command, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    this.child = child;
    let rest = '';
    const read = (chunk: Buffer) => {
      const lines = (rest + chunk.toString('utf8')).split(/\r?\n/);
      rest = lines.pop() ?? '';
      state.log.push(...lines);
      if (state.log.length > 500) state.log.splice(0, state.log.length - 500);
    };
    child.stdout!.on('data', read);
    child.stderr!.on('data', read);
    const end = (ok: boolean, message?: string) => {
      if (!state.running) return;
      if (rest) state.log.push(rest);
      if (message) state.log.push(message);
      state.running = false;
      state.ok = ok;
      this.child = null;
    };
    child.on('error', (err) => end(false, err.message));
    child.on('close', (code) => end(code === 0 && !this.stopped, this.stopped ? 'Stopped. Finished steps are saved; it continues next time.' : undefined));
  }

  stop() {
    if (!this.child?.pid) return;
    this.stopped = true;
    // Also ends the ffmpeg and Claude processes it started.
    if (process.platform === 'win32') execFile('taskkill', ['/PID', String(this.child.pid), '/T', '/F'], () => {});
    else this.child.kill();
  }
}
