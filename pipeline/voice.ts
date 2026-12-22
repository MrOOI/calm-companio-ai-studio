import fs from 'node:fs';
import { FPS, LENGTH, VOICE, requireEnv } from './config';
import type { Timeline, VideoScript, Word } from './types';

export interface Alignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

const SEPARATOR = '\n\n';

/** One recording for the whole script keeps the narrator consistent between scenes. */
export async function recordVoice(script: VideoScript, mp3Path: string): Promise<Alignment> {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE.id}/with-timestamps?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: { 'xi-api-key': requireEnv('ELEVENLABS_API_KEY'), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: script.scenes.map((s) => s.narration.trim()).join(SEPARATOR),
        model_id: VOICE.model,
        voice_settings: VOICE.settings,
      }),
      signal: AbortSignal.timeout(180_000),
    }
  );
  if (!res.ok) throw new Error(`ElevenLabs returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { audio_base64: string; alignment: Alignment | null };
  if (!data.alignment) throw new Error('ElevenLabs returned no timings');
  fs.writeFileSync(mp3Path, Buffer.from(data.audio_base64, 'base64'));
  return data.alignment;
}

/** Turns character timings into words, scene cuts and the final length. */
export function buildTimeline(script: VideoScript, alignment: Alignment): Timeline {
  const expected = script.scenes.map((s) => s.narration.trim()).join(SEPARATOR);
  if (alignment.characters.join('') !== expected) {
    throw new Error('The voice timings do not match the script. Run: npm run make-video redo voice');
  }
  const starts = alignment.character_start_times_seconds;
  const ends = alignment.character_end_times_seconds;

  const raw: Word[] = [];
  let offset = 0;
  script.scenes.forEach((s, scene) => {
    const text = s.narration.trim();
    for (const match of text.matchAll(/\S+/g)) {
      const first = offset + match.index;
      const last = first + match[0].length - 1;
      raw.push({ text: match[0], start: starts[first], end: ends[last], scene });
    }
    offset += text.length + SEPARATOR.length;
  });

  const lead = 0.1; // The voice starts almost at once.
  const tail = 0.3;
  const trimSec = Math.max(0, raw[0].start - lead);
  const speech = raw[raw.length - 1].end - trimSec;
  const tempo = Math.min(LENGTH.maxTempo, Math.max(LENGTH.minTempo, speech / (LENGTH.targetSec - tail)));
  const at = (t: number) => (t - trimSec) / tempo;

  const words = raw.map((w) => ({ ...w, start: at(w.start), end: at(w.end) }));
  const totalFrames = Math.ceil((words[words.length - 1].end + tail) * FPS);
  // Cut a moment before each scene's first word.
  const sceneFrames = script.scenes.map((_, i) =>
    i === 0 ? 0 : Math.round((words.find((w) => w.scene === i)!.start - 0.12) * FPS)
  );
  return { trimSec, tempo, totalFrames, words, sceneFrames: [...sceneFrames, totalFrames] };
}
