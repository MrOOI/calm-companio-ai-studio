import { spawn } from 'node:child_process';

function run(command: string, args: string[], cwd: string): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d));
    child.stderr.on('data', (d: Buffer) => (stderr += d));
    child.on('error', (e) => reject(new Error(`Could not start ${command}. Is FFmpeg installed? ${e.message}`)));
    child.on('close', (code) =>
      code === 0 ? resolve({ stdout, stderr }) : reject(new Error(`${command} failed: ${stderr.slice(-1200)}`))
    );
  });
}

export const ffmpeg = (args: string[], cwd: string) => run('ffmpeg', ['-hide_banner', '-nostats', '-y', ...args], cwd);
export const ffprobe = (args: string[], cwd: string) => run('ffprobe', ['-v', 'error', ...args], cwd);

export async function measureLoudness(file: string, cwd: string): Promise<{ lufs: number; peakDb: number }> {
  const { stderr } = await ffmpeg(['-i', file, '-vn', '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], cwd);
  const json = JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1));
  return { lufs: Number(json.input_i), peakDb: Number(json.input_tp) };
}
