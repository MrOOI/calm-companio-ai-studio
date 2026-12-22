import fs from 'node:fs';
import path from 'node:path';
import { askClaude, parseJsonReply } from './claude';
import { HEROES, IMAGE_MODEL, IMAGE_STYLE, ROOT, requireEnv } from './config';
import { ffmpeg } from './ffmpeg';
import type { SceneScript, Topic, VideoScript } from './types';

export const sceneImage = (i: number) => `scene-${String(i + 1).padStart(2, '0')}.jpg`;

function buildPrompt(scene: SceneScript, topic: Topic): string {
  const { look, palette } = HEROES[topic.hero];
  const hero = scene.showsHero
    ? ` The hero is the same character as in image 0: ${look}. Keep this design exactly, in a new pose and camera angle.`
    : '';
  return `${scene.image}${hero} Palette: ${palette}. ${IMAGE_STYLE}`;
}

async function generateImage(scene: SceneScript, topic: Topic, reference: Buffer | null, outPath: string) {
  let lastError = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 4000 * attempt));
    const form = new FormData();
    form.append('prompt', buildPrompt(scene, topic));
    form.append('width', '1088');
    form.append('height', '1920');
    form.append('seed', String(Math.floor(Math.random() * 1e9)));
    if (scene.showsHero && reference) {
      form.append('input_image_0', new Blob([new Uint8Array(reference)], { type: 'image/jpeg' }), 'hero.jpg');
    }
    try {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${requireEnv('CLOUDFLARE_ACCOUNT_ID')}/ai/run/${IMAGE_MODEL}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${requireEnv('CLOUDFLARE_API_TOKEN')}` },
          body: form,
          signal: AbortSignal.timeout(120_000),
        }
      );
      const body = await res.text();
      if (res.ok) {
        const image = (JSON.parse(body) as { result?: { image?: string } }).result?.image;
        if (image) {
          fs.writeFileSync(outPath, Buffer.from(image, 'base64'));
          return;
        }
      }
      lastError = `${res.status}: ${body.slice(0, 300)}`;
      if ([400, 401, 403].includes(res.status)) break; // Trying again cannot help.
    } catch (err) {
      lastError = String(err);
    }
  }
  throw new Error(`Image generation failed for ${path.basename(outPath)}. ${lastError}`);
}

interface Verdict { scene: number; ok: boolean; problem?: string; newPrompt?: string }

async function reviewImages(script: VideoScript, topic: Topic, dir: string, scenes: number[]): Promise<Verdict[]> {
  for (const i of scenes) {
    await ffmpeg(['-i', sceneImage(i), '-vf', 'scale=540:-2', '-q:v', '4', `review-${i + 1}.jpg`], dir);
  }
  const list = scenes
    .map((i) => {
      const s = script.scenes[i];
      return `Scene ${i + 1}: file review-${i + 1}.jpg\n  Narration: ${s.narration}\n  Requested: ${s.image}\n  Hero visible: ${s.showsHero}`;
    })
    .join('\n');
  const reply = await askClaude(
    `You are the art director of a dark-fantasy Shorts channel. Read each image file below, and hero.jpg, the reference for the hero (${HEROES[topic.hero].look}).
Reject an image only for faults a viewer would notice on a phone: extra or broken limbs or hands, fused or duplicated weapons, a clearly different hero, a duplicated hero, readable text or a watermark, graphic gore, or a picture that does not fit the narration. Small imperfections are fine.
For a rejected image, write newPrompt: a simpler shot of 25-45 words that avoids the fault. Call the hero "the hero" and do not describe their looks.

${list}

Reply with JSON only, one entry per scene: [{"scene": 1, "ok": true, "problem": "", "newPrompt": ""}]`,
    { cwd: dir, readFiles: true }
  );
  const verdicts = parseJsonReply<Verdict[]>(reply);
  for (const i of scenes) {
    if (!verdicts.some((v) => v.scene === i + 1)) throw new Error(`The image review skipped scene ${i + 1}`);
    fs.rmSync(path.join(dir, `review-${i + 1}.jpg`), { force: true });
  }
  return verdicts;
}

/** Makes missing images, reviews them, and redoes rejected ones up to twice. Returns unresolved problems. */
export async function makeImages(script: VideoScript, topic: Topic, dir: string): Promise<string[]> {
  const refSource = HEROES[topic.hero].reference;
  if (!refSource) throw new Error(`${topic.hero} has no reference image yet. Add one in pipeline/config.ts.`);
  // The image model accepts references up to 512 px.
  await ffmpeg(['-i', path.join(ROOT, refSource), '-vf', 'scale=-2:512', '-q:v', '2', 'hero.jpg'], dir);
  const reference = fs.readFileSync(path.join(dir, 'hero.jpg'));

  const scenes = script.scenes.map((s) => ({ ...s }));
  let pending = scenes.map((_, i) => i);
  for (let round = 0; ; round++) {
    const missing = pending.filter((i) => !fs.existsSync(path.join(dir, sceneImage(i))));
    const results = await Promise.allSettled(
      missing.map((i) => generateImage(scenes[i], topic, reference, path.join(dir, sceneImage(i))))
    );
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) throw (failed as PromiseRejectedResult).reason;

    const verdicts = await reviewImages({ ...script, scenes }, topic, dir, pending);
    const rejected = verdicts.filter((v) => !v.ok && pending.includes(v.scene - 1));
    if (!rejected.length) return [];
    const notes = rejected.map((v) => `scene ${v.scene}: ${v.problem}`);
    if (round === 2) return notes;
    notes.forEach((n) => console.log(`   redoing ${n}`));
    pending = rejected.map((v) => v.scene - 1);
    for (const v of rejected) {
      if (v.newPrompt) scenes[v.scene - 1].image = v.newPrompt;
      fs.rmSync(path.join(dir, sceneImage(v.scene - 1)), { force: true });
    }
  }
}
