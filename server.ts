import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  CUT_SYNC_CONFIGS,
  SpeechSegment,
  VideoCutId,
  VoiceSyncMode,
  buildVoiceSyncFilterChain,
  clampNumber,
  parseSilenceDetectOutput,
  planVoiceSync,
} from './src/utils/voiceSync';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

const DOWNLOADABLE_VIDEOS: Record<string, string> = {
  'calm-companion-cozy-cabin-ready.mp4': 'calm-companion-cozy-cabin-ready.mp4',
  'calm-companion-cozy-cabin-10min.mp4': 'calm-companion-cozy-cabin-10min.mp4',
  'calm-companion-peaceful-christmas-2min.mp4':
    'calm-companion-peaceful-christmas-2min.mp4',
  'calm-companion-sad-beginnings-bristleback.mp4':
    'calm-companion-sad-beginnings-bristleback.mp4',
  'calm-companion-slardar-guardian-of-the-deep.mp4':
    'calm-companion-slardar-guardian-of-the-deep.mp4',
  'calm-companion-slark-dark-reef.mp4': 'calm-companion-slark-dark-reef.mp4',
  'calm-companion-slark-predator-cut.mp4':
    'calm-companion-slark-predator-cut.mp4',
  'calm-companion-night-stalker-balanar.mp4':
    'calm-companion-night-stalker-balanar.mp4',
  'calm-companion-centaur-warrunner-bradwarden.mp4':
    'calm-companion-centaur-warrunner-bradwarden.mp4',
  'calm-companion-pudge-endless-carnage.mp4':
    'calm-companion-pudge-endless-carnage.mp4',
  'calm-companion-enchantress-aiushtha.mp4':
    'calm-companion-enchantress-aiushtha.mp4',
};

const MIXED_VIDEO_DIR = path.join(os.tmpdir(), 'calm-companion-mixed');
fs.mkdirSync(MIXED_VIDEO_DIR, { recursive: true });

// Purge any leftover mixed MP4s from previous server runs so stale voices cannot remain on disk
try {
  for (const entry of fs.readdirSync(MIXED_VIDEO_DIR)) {
    fs.unlinkSync(path.join(MIXED_VIDEO_DIR, entry));
  }
} catch {
  // Ignore cleanup errors on startup
}

const VALID_CUTS: readonly VideoCutId[] = [
  'slark',
  'slark-cut',
  'night-stalker',
  'centaur-warrunner',
  'pudge',
  'enchantress',
  'slardar',
  'bristleback',
  'christmas',
  'trailer',
  'extended',
];

function parseCutId(raw: unknown): VideoCutId | null {
  if (typeof raw !== 'string') return null;
  return (VALID_CUTS as readonly string[]).includes(raw) ? (raw as VideoCutId) : null;
}

function resolveAssetPath(filename: string): string | null {
  const candidates = [
    path.resolve(__dirname, 'public', 'assets', filename),
    path.resolve(__dirname, 'dist', 'assets', filename),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function runProcessCapture(
  command: string,
  args: string[]
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
      if (stdout.length > 32000) {
        stdout = stdout.slice(-32000);
      }
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
      if (stderr.length > 64000) {
        stderr = stderr.slice(-64000);
      }
    });
    child.on('error', (err) => reject(err));
    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(`${command} exited with code ${code}: ${stderr.slice(-600)}`));
      }
    });
  });
}

function runFfmpeg(args: string[]): Promise<void> {
  return runProcessCapture('ffmpeg', args).then(() => undefined);
}

async function analyzeVoiceAudio(
  inputPath: string,
  expectedCueCount: number
): Promise<{
  totalDurationSec: number;
  segments: SpeechSegment[];
}> {
  const { stdout } = await runProcessCapture('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    inputPath,
  ]);
  const parsedDur = parseFloat(stdout.trim());
  const totalDurationSec = Number.isFinite(parsedDur) && parsedDur > 0 ? parsedDur : 30.0;

  const thresholds = [
    'silencedetect=noise=-38dB:d=0.16',
    'silencedetect=noise=-34dB:d=0.09',
    'silencedetect=noise=-30dB:d=0.06',
  ];

  let bestSegments: SpeechSegment[] = [];
  for (const filterArg of thresholds) {
    const { stderr } = await runProcessCapture('ffmpeg', [
      '-hide_banner',
      '-nostats',
      '-i',
      inputPath,
      '-af',
      filterArg,
      '-f',
      'null',
      '-',
    ]);
    const parsed = parseSilenceDetectOutput(stderr, totalDurationSec);
    if (parsed.length > bestSegments.length) {
      bestSegments = parsed;
    }
    if (expectedCueCount <= 0 || parsed.length >= expectedCueCount) {
      return { totalDurationSec, segments: parsed };
    }
  }

  return { totalDurationSec, segments: bestSegments };
}

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Prevent browser caching of base MP4 previews when switching or resetting tracks
  app.use('/assets', (req, res, next) => {
    if (req.path.endsWith('.mp4')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
    next();
  });

  // Safe attachment download for pre-mastered videos (< 25 MB)
  app.get('/api/download/:filename', (req, res) => {
    const requested = req.params.filename;
    const safeName = DOWNLOADABLE_VIDEOS[requested];
    if (!safeName) {
      res.status(404).json({ error: 'Video asset not found.' });
      return;
    }

    const filePath = resolveAssetPath(safeName);
    if (!filePath) {
      res.status(404).json({ error: 'Video asset file is missing on disk.' });
      return;
    }

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(filePath);
  });

  const mixedFileNames = new Map<string, string>();
  const activeMixedIdByCut = new Map<VideoCutId, string>();

  const removeMixedFileById = (oldId: string | undefined) => {
    if (!oldId) return;
    mixedFileNames.delete(oldId);
    const oldPath = path.join(MIXED_VIDEO_DIR, `mixed-${oldId}.mp4`);
    fs.promises.unlink(oldPath).catch(() => {});
  };

  app.delete('/api/mixed-video/cut/:cut', (req, res) => {
    const cut = parseCutId(req.params.cut);
    if (!cut) {
      res.status(400).json({ error: 'Invalid video cut.' });
      return;
    }
    const prevId = activeMixedIdByCut.get(cut);
    activeMixedIdByCut.delete(cut);
    removeMixedFileById(prevId);
    res.json({ cleared: true, cut });
  });

  // Mix user's ElevenLabs voiceover (-14 dB) above rain/score bed (-30 dB) with scene synchronization
  app.post(
    '/api/mix-voiceover',
    express.raw({
      type: () => true,
      limit: '25mb',
    }),
    async (req, res) => {
      const cut = parseCutId(req.query.cut);
      if (!cut) {
        res.status(400).json({ error: 'Missing or invalid target video cut.' });
        return;
      }
      const syncMode: VoiceSyncMode =
        req.query.syncMode === 'scene-locked' ||
        req.query.syncMode === 'tempo-fit' ||
        req.query.syncMode === 'manual'
          ? req.query.syncMode
          : 'auto';
      const paceMultiplier = clampNumber(
        parseFloat(String(req.query.pace ?? '1.0')),
        0.75,
        1.25
      );
      const offsetSec = clampNumber(
        parseFloat(String(req.query.offset ?? '0.0')),
        -2.0,
        4.0
      );

      const sourceVideoName =
        cut === 'extended'
          ? 'calm-companion-cozy-cabin-10min.mp4'
          : cut === 'christmas'
          ? 'calm-companion-peaceful-christmas-2min.mp4'
          : cut === 'bristleback'
          ? 'calm-companion-sad-beginnings-bristleback.mp4'
          : cut === 'slardar'
          ? 'calm-companion-slardar-guardian-of-the-deep.mp4'
          : cut === 'slark-cut'
          ? 'calm-companion-slark-predator-cut.mp4'
          : cut === 'night-stalker'
          ? 'calm-companion-night-stalker-balanar.mp4'
          : cut === 'centaur-warrunner'
          ? 'calm-companion-centaur-warrunner-bradwarden.mp4'
          : cut === 'pudge'
          ? 'calm-companion-pudge-endless-carnage.mp4'
          : cut === 'enchantress'
          ? 'calm-companion-enchantress-aiushtha.mp4'
          : cut === 'slark'
          ? 'calm-companion-slark-dark-reef.mp4'
          : 'calm-companion-cozy-cabin-ready.mp4';
      const sourceVideoPath = resolveAssetPath(sourceVideoName);
      if (!sourceVideoPath) {
        res.status(404).json({ error: 'Base mastered video not found.' });
        return;
      }

      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length < 1024) {
        res.status(400).json({ error: 'Please upload a valid MP3, WAV, or M4A audio file.' });
        return;
      }

      const voiceSha256 = crypto
        .createHash('sha256')
        .update(body)
        .digest('hex')
        .slice(0, 12);
      const id = crypto.randomBytes(8).toString('hex');
      const inputAudioPath = path.join(MIXED_VIDEO_DIR, `vo-${cut}-${id}.audio`);
      const filterScriptPath = path.join(MIXED_VIDEO_DIR, `filter-${cut}-${id}.txt`);
      const outputVideoPath = path.join(MIXED_VIDEO_DIR, `mixed-${id}.mp4`);

      try {
        await fs.promises.writeFile(inputAudioPath, body);

        const expectedCueCount = CUT_SYNC_CONFIGS[cut].anchors.length;
        const { totalDurationSec, segments } = await analyzeVoiceAudio(
          inputAudioPath,
          expectedCueCount
        );
        const syncPlan = planVoiceSync({
          cut,
          syncMode,
          paceMultiplier,
          offsetSec,
          totalDurationSec,
          segments,
        });

        // Mix: voiceover normalized to -14 LUFS and synced to script cues,
        // bed lowered to -30 dB, combined peaks strictly limited below -12 dB.
        const bedTrimDb =
          cut === 'bristleback' ||
          cut === 'slardar' ||
          cut === 'slark' ||
          cut === 'slark-cut' ||
          cut === 'night-stalker' ||
          cut === 'centaur-warrunner' ||
          cut === 'pudge' ||
          cut === 'enchantress'
            ? '-8dB'
            : cut === 'christmas'
            ? '-6dB'
            : '-1.5dB';
        const fadeOutStart =
          cut === 'extended'
            ? 595
            : cut === 'bristleback'
            ? 120
            : cut === 'enchantress'
            ? 67
            : cut === 'centaur-warrunner' || cut === 'pudge'
            ? 65
            : cut === 'slardar'
            ? 57
            : cut === 'night-stalker'
            ? 58
            : cut === 'slark-cut'
            ? 50
            : cut === 'slark'
            ? 58
            : cut === 'christmas'
            ? 115
            : 104;
        const fadeOutDur =
          cut === 'extended' || cut === 'bristleback'
            ? 5
            : cut === 'slardar'
            ? 3
            : cut === 'slark' ||
              cut === 'slark-cut' ||
              cut === 'night-stalker' ||
              cut === 'centaur-warrunner' ||
              cut === 'pudge' ||
              cut === 'enchantress'
            ? 1.5
            : 4;

        const voiceChain = buildVoiceSyncFilterChain(syncPlan);
        const filterComplex = [
          `[0:a]volume=${bedTrimDb},aresample=48000,aformat=sample_rates=48000:channel_layouts=stereo[bed]`,
          voiceChain,
          `[bed][voice]amix=inputs=2:duration=first:dropout_transition=3:normalize=0,alimiter=limit=-12.8dB:attack=5:release=120:level=disabled,afade=t=out:st=${fadeOutStart}:d=${fadeOutDur}[aout]`,
        ].join(';');

        await fs.promises.writeFile(filterScriptPath, filterComplex, 'utf8');

        const args = [
          '-y',
          '-i',
          sourceVideoPath,
          '-i',
          inputAudioPath,
          '-filter_complex_script',
          filterScriptPath,
          '-map',
          '0:v',
          '-map',
          '[aout]',
          '-c:v',
          'copy',
          '-c:a',
          'aac',
          '-ar',
          '48000',
          '-b:a',
          '128k',
          '-movflags',
          '+faststart',
          '-shortest',
          outputVideoPath,
        ];

        await runFfmpeg(args);
        const stat = await fs.promises.stat(outputVideoPath);

        const outFilename =
          cut === 'extended'
            ? 'calm-companion-cozy-cabin-10min-voiced.mp4'
            : cut === 'bristleback'
            ? 'calm-companion-sad-beginnings-bristleback-voiced.mp4'
            : cut === 'slardar'
            ? 'calm-companion-slardar-voiced-ready.mp4'
            : cut === 'slark-cut'
            ? 'calm-companion-slark-predator-voiced-ready.mp4'
            : cut === 'night-stalker'
            ? 'calm-companion-night-stalker-voiced-ready.mp4'
            : cut === 'centaur-warrunner'
            ? 'calm-companion-centaur-warrunner-voiced-ready.mp4'
            : cut === 'pudge'
            ? 'calm-companion-pudge-voiced-ready.mp4'
            : cut === 'enchantress'
            ? 'calm-companion-enchantress-voiced-ready.mp4'
            : cut === 'slark'
            ? 'calm-companion-slark-voiced-ready.mp4'
            : cut === 'christmas'
            ? 'calm-companion-peaceful-christmas-voiced.mp4'
            : 'calm-companion-cozy-cabin-voiced-ready.mp4';

        // Delete prior mixed MP4 for this cut so old tracks are immediately purged
        const previousId = activeMixedIdByCut.get(cut);
        if (previousId && previousId !== id) {
          removeMixedFileById(previousId);
        }
        activeMixedIdByCut.set(cut, id);
        mixedFileNames.set(id, outFilename);

        const cacheBust = Date.now();
        res.json({
          id,
          cut,
          voiceSha256,
          previewUrl: `/api/mixed-video/${id}?inline=1&v=${cacheBust}`,
          downloadUrl: `/api/mixed-video/${id}?v=${cacheBust}`,
          filename: outFilename,
          bytes: stat.size,
          syncPlan: {
            strategy: syncPlan.strategy,
            summary: syncPlan.summary,
            effectiveTempo: syncPlan.effectiveTempo,
            offsetAppliedSec: syncPlan.offsetAppliedSec,
            matchedCues: syncPlan.matchedCues,
            placements: syncPlan.placements,
          },
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Voiceover mixing failed.';
        res.status(500).json({ error: message });
      } finally {
        fs.promises.unlink(inputAudioPath).catch(() => {});
        fs.promises.unlink(filterScriptPath).catch(() => {});
      }
    }
  );

  app.get('/api/mixed-video/:id', (req, res) => {
    const id = req.params.id;
    if (!/^[a-f0-9]{16}$/.test(id)) {
      res.status(400).json({ error: 'Invalid video identifier.' });
      return;
    }
    const filePath = path.join(MIXED_VIDEO_DIR, `mixed-${id}.mp4`);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Mixed video expired or not found.' });
      return;
    }
    res.setHeader('Content-Type', 'video/mp4');
    if (req.query.inline !== '1') {
      const dlName =
        mixedFileNames.get(id) ?? 'calm-companion-guided-voice-ready.mp4';
      res.setHeader('Content-Disposition', `attachment; filename="${dlName}"`);
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(filePath);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Calm Companion Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
