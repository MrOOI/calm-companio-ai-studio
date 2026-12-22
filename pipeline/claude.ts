import { spawn } from 'node:child_process';

/** Runs Claude Code non-interactively with your own login. The prompt goes through stdin. */
export function askClaude(prompt: string, opts: { cwd: string; readFiles?: boolean; model?: 'sonnet' | 'opus' }): Promise<string> {
  // A fixed command string: nothing from the prompt or the web reaches the shell.
  const tools = opts.readFiles ? '--tools Read --allowedTools Read' : '--tools ""';
  return new Promise((resolve, reject) => {
    const child = spawn(`claude -p --model ${opts.model ?? 'sonnet'} --output-format json ${tools}`, {
      cwd: opts.cwd,
      shell: true,
      timeout: 5 * 60_000,
    });
    let out = '';
    let err = '';
    child.stdout.on('data', (d: Buffer) => (out += d));
    child.stderr.on('data', (d: Buffer) => (err += d));
    child.on('error', reject);
    child.on('close', (code) => {
      try {
        const reply = JSON.parse(out) as { result?: string; is_error?: boolean };
        if (code === 0 && !reply.is_error && reply.result) return resolve(reply.result);
      } catch {
        // Falls through to the error below.
      }
      reject(new Error(`Claude failed (exit ${code}): ${(err || out).slice(-500)}`));
    });
    child.stdin.end(prompt);
  });
}

export function parseJsonReply<T>(reply: string): T {
  const start = reply.search(/[[{]/);
  const end = Math.max(reply.lastIndexOf('}'), reply.lastIndexOf(']'));
  if (start < 0 || end < start) throw new Error(`Claude did not return JSON: ${reply.slice(0, 200)}`);
  return JSON.parse(reply.slice(start, end + 1)) as T;
}
