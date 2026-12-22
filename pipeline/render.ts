import fs from 'node:fs';
import path from 'node:path';
import { buildAss } from './captions';
import { FPS, HEIGHT, WIDTH } from './config';
import { ffmpeg, ffprobe, measureLoudness } from './ffmpeg';
import { sceneImage } from './images';
import { writeScore } from './score';
import type { Timeline, VideoScript } from './types';

export interface Shot { scene: number; frames: number; zoom: [number, number]; x: [number, number]; y: [number, number] }

// Zoom, then the camera position from start to end (0-1 inside the free space).
const MOVES: Array<Omit<Shot, 'scene' | 'frames'>> = [
  { zoom: [1.05, 1.3], x: [0.5, 0.5], y: [0.5, 0.42] }, // push in
  { zoom: [1.2, 1.24], x: [0.15, 0.85], y: [0.45, 0.45] }, // pan right
  { zoom: [1.34, 1.08], x: [0.5, 0.5], y: [0.4, 0.5] }, // pull back
  { zoom: [1.22, 1.26], x: [0.5, 0.5], y: [0.85, 0.25] }, // tilt up
  { zoom: [1.2, 1.24], x: [0.85, 0.2], y: [0.5, 0.45] }, // pan left
];
const PUNCH_IN: Omit<Shot, 'scene' | 'frames'> = { zoom: [1.5, 1.68], x: [0.5, 0.5], y: [0.36, 0.33] };
const LONG_SCENE_FRAMES = 4.4 * FPS;

/** One shot per scene; long scenes get a second, closer shot so the picture keeps changing. */
export function planShots(sceneFrames: number[]): Shot[] {
  const shots: Shot[] = [];
  for (let scene = 0; scene < sceneFrames.length - 1; scene++) {
    const frames = sceneFrames[scene + 1] - sceneFrames[scene];
    const move = MOVES[scene % MOVES.length];
    if (frames > LONG_SCENE_FRAMES) {
      const first = Math.round(frames * 0.55);
      shots.push({ scene, frames: first, ...move }, { scene, frames: frames - first, ...PUNCH_IN });
    } else {
      shots.push({ scene, frames, ...move });
    }
  }
  return shots;
}

function shotFilter(shot: Shot, index: number): string {
  const p = `(on/${shot.frames})`;
  const lerp = ([a, b]: [number, number]) => `(${a}+${(b - a).toFixed(4)}*${p})`;
  return (
    `[${index}:v]scale=${WIDTH * 2}:${HEIGHT * 2}:force_original_aspect_ratio=increase:flags=lanczos,` +
    `crop=${WIDTH * 2}:${HEIGHT * 2},setsar=1,` +
    `zoompan=z='${lerp(shot.zoom)}':x='(iw-iw/zoom)*${lerp(shot.x)}':y='(ih-ih/zoom)*${lerp(shot.y)}'` +
    `:d=${shot.frames}:s=${WIDTH}x${HEIGHT}:fps=${FPS},format=yuv420p[v${index}]`
  );
}

export async function renderVideo(script: VideoScript, timeline: Timeline, heroName: string, dir: string) {
  const seconds = timeline.totalFrames / FPS;
  const revealWord = heroName.split(' ')[0].toLowerCase();
  const reveal = timeline.words.find((w) => w.text.toLowerCase().startsWith(revealWord));
  writeScore(path.join(dir, 'score.wav'), seconds, [
    { at: 0, power: 0.75 },
    ...timeline.sceneFrames.slice(1, -1).map((f) => ({ at: f / FPS, power: 0.28 })),
    ...(reveal ? [{ at: reveal.start, power: 0.85 }] : []),
  ]);

  // The music dips under the voice, then everything is brought to -14 LUFS, YouTube's level.
  await ffmpeg(
    [
      '-i', 'voice.mp3', '-i', 'score.wav', '-filter_complex',
      `[0:a]atrim=start=${timeline.trimSec.toFixed(4)},asetpts=PTS-STARTPTS,atempo=${timeline.tempo.toFixed(4)},` +
        `aresample=48000,aformat=channel_layouts=stereo,highpass=f=75,acompressor=threshold=-20dB:ratio=2.8:attack=8:release=180,` +
        `loudnorm=I=-16:TP=-2:LRA=6,aresample=48000,apad,atrim=0:${seconds.toFixed(4)},asplit=2[voice][key];` +
        `[1:a]volume=-9dB[bed];[bed][key]sidechaincompress=threshold=0.04:ratio=4:attack=15:release=320[ducked];` +
        `[voice][ducked]amix=inputs=2:duration=first:normalize=0[out]`,
      '-map', '[out]', '-ar', '48000', 'mix.wav',
    ],
    dir
  );
  const { lufs } = await measureLoudness('mix.wav', dir);

  const hookEnd = Math.min(2.6, timeline.sceneFrames[1] / FPS);
  fs.writeFileSync(path.join(dir, 'captions.ass'), buildAss(timeline, script.hookText, hookEnd));

  const shots = planShots(timeline.sceneFrames);
  const filters = [
    ...shots.map(shotFilter),
    `${shots.map((_, i) => `[v${i}]`).join('')}concat=n=${shots.length}:v=1:a=0,` +
      `eq=contrast=1.04:saturation=0.96,vignette=PI/5,subtitles=captions.ass[vout]`,
    `[${shots.length}:a]volume=${(-14 - lufs).toFixed(2)}dB,alimiter=limit=-1.5dB:level=disabled,aresample=48000[aout]`,
  ];
  await ffmpeg(
    [
      ...shots.flatMap((s) => ['-i', sceneImage(s.scene)]), '-i', 'mix.wav',
      '-filter_complex', filters.join(';'), '-map', '[vout]', '-map', '[aout]',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', seconds.toFixed(4), 'rendering.mp4',
    ],
    dir
  );
  fs.renameSync(path.join(dir, 'rendering.mp4'), path.join(dir, 'video.mp4'));
  fs.rmSync(path.join(dir, 'mix.wav'));
  fs.rmSync(path.join(dir, 'score.wav'));
}

/** Technical checks on the finished file. Returns the measurements and any problems. */
export async function checkVideo(dir: string, timeline: Timeline, limits: { minSec: number; maxSec: number }) {
  const { stdout } = await ffprobe(['-show_entries', 'stream=codec_type,width,height,nb_frames:format=duration', '-of', 'json', 'video.mp4'], dir);
  const info = JSON.parse(stdout) as {
    streams: Array<{ codec_type: string; width?: number; height?: number; nb_frames?: string }>;
    format: { duration: string };
  };
  const video = info.streams.find((s) => s.codec_type === 'video');
  const seconds = Number(info.format.duration);
  const problems: string[] = [];
  if (video?.width !== WIDTH || video?.height !== HEIGHT) problems.push(`Size is ${video?.width}x${video?.height}.`);
  if (Math.abs(Number(video?.nb_frames) - timeline.totalFrames) > 1) {
    problems.push(`Has ${video?.nb_frames} frames, expected ${timeline.totalFrames}.`);
  }
  if (seconds < limits.minSec || seconds > limits.maxSec) problems.push(`Length is ${seconds.toFixed(1)}s.`);
  const { lufs, peakDb } = await measureLoudness('video.mp4', dir);
  if (Math.abs(lufs + 14) > 1.5) problems.push(`Loudness is ${lufs} LUFS, expected about -14.`);
  if (peakDb > -0.5) problems.push(`Audio peaks at ${peakDb} dB.`);
  const black = await ffmpeg(['-i', 'video.mp4', '-an', '-vf', 'blackdetect=d=0.3:pix_th=0.05', '-f', 'null', '-'], dir);
  if (black.stderr.includes('black_start')) problems.push('Contains black frames.');
  return { seconds, lufs, peakDb, problems };
}
