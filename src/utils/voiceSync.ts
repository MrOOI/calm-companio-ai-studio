export type VideoCutId =
  | 'slark'
  | 'slark-cut'
  | 'night-stalker'
  | 'centaur-warrunner'
  | 'pudge'
  | 'enchantress'
  | 'slardar'
  | 'bristleback'
  | 'christmas'
  | 'trailer'
  | 'extended';

export type VoiceSyncMode = 'auto' | 'scene-locked' | 'tempo-fit' | 'manual';

export interface ScriptAnchor {
  id: string;
  label: string;
  startSec: number;
  maxEndSec: number;
}

export interface CutSyncConfig {
  totalDurationSec: number;
  targetStartSec: number;
  targetEndSec: number;
  anchors: ScriptAnchor[];
}

export interface SpeechSegment {
  startSec: number;
  endSec: number;
  durationSec: number;
}

export interface VoicePlacement {
  anchorId?: string;
  anchorLabel?: string;
  targetStartSec: number;
  targetEndSec: number;
  srcStartSec: number;
  srcEndSec: number;
  delayMs: number;
  tempo: number;
  fadeOutAtSec?: number;
}

export interface VoiceSyncPlan {
  strategy: 'scene-locked' | 'tempo-fit' | 'manual';
  summary: string;
  effectiveTempo: number;
  offsetAppliedSec: number;
  matchedCues: number;
  placements: VoicePlacement[];
}

export interface MixedVideoInfo {
  cut: VideoCutId;
  previewUrl: string;
  downloadUrl: string;
  filename: string;
  bytes: number;
  voiceSha256?: string;
  syncSummary?: string;
  syncPlan?: VoiceSyncPlan;
}

export interface CutVoiceState<TFile = File> {
  voiceFile: TFile | null;
  voiceFileName: string;
  voicePreviewUrl: string;
  voiceBytes: number;
  syncMode: VoiceSyncMode;
  pace: number;
  offset: number;
  mixing: boolean;
  error: string;
  mixedVideo: MixedVideoInfo | null;
}

export function createDefaultCutVoiceState<TFile = File>(): CutVoiceState<TFile> {
  return {
    voiceFile: null,
    voiceFileName: '',
    voicePreviewUrl: '',
    voiceBytes: 0,
    syncMode: 'auto',
    pace: 1.0,
    offset: 0.0,
    mixing: false,
    error: '',
    mixedVideo: null,
  };
}

export function createInitialVoiceStateMap<TFile = File>(): Record<
  VideoCutId,
  CutVoiceState<TFile>
> {
  return {
    slark: createDefaultCutVoiceState<TFile>(),
    'slark-cut': createDefaultCutVoiceState<TFile>(),
    'night-stalker': createDefaultCutVoiceState<TFile>(),
    'centaur-warrunner': createDefaultCutVoiceState<TFile>(),
    pudge: createDefaultCutVoiceState<TFile>(),
    enchantress: createDefaultCutVoiceState<TFile>(),
    slardar: createDefaultCutVoiceState<TFile>(),
    bristleback: createDefaultCutVoiceState<TFile>(),
    christmas: createDefaultCutVoiceState<TFile>(),
    trailer: createDefaultCutVoiceState<TFile>(),
    extended: createDefaultCutVoiceState<TFile>(),
  };
}

export function updateCutVoiceState<TFile = File>(
  prev: Record<VideoCutId, CutVoiceState<TFile>>,
  cut: VideoCutId,
  patch: Partial<CutVoiceState<TFile>>
): Record<VideoCutId, CutVoiceState<TFile>> {
  return {
    ...prev,
    [cut]: {
      ...prev[cut],
      ...patch,
    },
  };
}

export function prepareNewVoiceUploadState<TFile = File>(
  prev: Record<VideoCutId, CutVoiceState<TFile>>,
  cut: VideoCutId,
  file: TFile,
  fileName: string,
  fileBytes: number,
  previewUrl: string
): Record<VideoCutId, CutVoiceState<TFile>> {
  return {
    ...prev,
    [cut]: {
      ...prev[cut],
      voiceFile: file,
      voiceFileName: fileName,
      voiceBytes: fileBytes,
      voicePreviewUrl: previewUrl,
      mixing: true,
      error: '',
      // Strictly drop any previous mixed MP4 immediately so old voices can never play or download
      mixedVideo: null,
    },
  };
}

export function clearCutVoiceState<TFile = File>(
  prev: Record<VideoCutId, CutVoiceState<TFile>>,
  cut: VideoCutId
): Record<VideoCutId, CutVoiceState<TFile>> {
  return {
    ...prev,
    [cut]: {
      ...createDefaultCutVoiceState<TFile>(),
      syncMode: prev[cut].syncMode,
      pace: prev[cut].pace,
      offset: prev[cut].offset,
    },
  };
}

export const CUT_SYNC_CONFIGS: Record<VideoCutId, CutSyncConfig> = {
  slark: {
    totalDurationSec: 60.0,
    targetStartSec: 0.35,
    targetEndSec: 56.9,
    anchors: [
      { id: 'k1', label: 'The Hook', startSec: 0.35, maxEndSec: 4.95 },
      { id: 'k2', label: 'Dark Reef', startSec: 5.2, maxEndSec: 12.85 },
      { id: 'k3', label: 'The Prisoner', startSec: 13.15, maxEndSec: 19.85 },
      { id: 'k4', label: 'The Escape', startSec: 20.15, maxEndSec: 31.8 },
      { id: 'k5', label: 'Betrayal', startSec: 32.25, maxEndSec: 40.8 },
      { id: 'k6', label: 'Freedom', startSec: 41.3, maxEndSec: 50.8 },
      { id: 'k7a', label: 'The Prisoner Lost', startSec: 51.15, maxEndSec: 54.15 },
      { id: 'k7b', label: 'The Predator', startSec: 54.35, maxEndSec: 56.95 },
    ],
  },
  'slark-cut': {
    totalDurationSec: 52.0,
    targetStartSec: 0.3,
    targetEndSec: 48.95,
    anchors: [
      { id: 'k1', label: 'The Hook', startSec: 0.3, maxEndSec: 4.75 },
      { id: 'k2', label: 'Dark Reef', startSec: 5.05, maxEndSec: 11.75 },
      { id: 'k3', label: 'The Prisoner', startSec: 12.05, maxEndSec: 18.75 },
      { id: 'k4', label: 'The Escape', startSec: 19.05, maxEndSec: 26.25 },
      { id: 'k5', label: 'Betrayal', startSec: 26.6, maxEndSec: 34.15 },
      { id: 'k6', label: 'Freedom', startSec: 34.6, maxEndSec: 42.65 },
      { id: 'k7a', label: 'The Prisoner Lost', startSec: 43.1, maxEndSec: 46.0 },
      { id: 'k7b', label: 'The Predator', startSec: 46.2, maxEndSec: 48.95 },
    ],
  },
  'night-stalker': {
    totalDurationSec: 59.5,
    targetStartSec: 0.5,
    targetEndSec: 58.12,
    anchors: [
      { id: 'ns1', label: 'The First Night', startSec: 0.5, maxEndSec: 5.8 },
      { id: 'ns2', label: 'World of Darkness', startSec: 6.35, maxEndSec: 12.8 },
      { id: 'ns3', label: 'The First Day', startSec: 13.3, maxEndSec: 20.3 },
      { id: 'ns4', label: 'The Last One', startSec: 20.9, maxEndSec: 27.3 },
      { id: 'ns5', label: 'Balanar', startSec: 27.8, maxEndSec: 36.3 },
      { id: 'ns6', label: 'The Nightmare', startSec: 36.65, maxEndSec: 46.9 },
      { id: 'ns7', label: 'The Final Watcher', startSec: 47.2, maxEndSec: 58.2 },
    ],
  },
  'centaur-warrunner': {
    totalDurationSec: 66.8,
    targetStartSec: 0.25,
    targetEndSec: 65.25,
    anchors: [
      { id: 'cw1', label: 'The Hook', startSec: 0.25, maxEndSec: 6.2 },
      { id: 'cw2', label: 'The Centaur Clans', startSec: 6.55, maxEndSec: 13.55 },
      { id: 'cw3', label: 'The Arena of Omexe', startSec: 13.95, maxEndSec: 22.4 },
      { id: 'cw4', label: 'Bradwarden', startSec: 22.75, maxEndSec: 30.65 },
      { id: 'cw5', label: 'The Champion', startSec: 31.05, maxEndSec: 41.95 },
      { id: 'cw6', label: 'The Empty Victory', startSec: 42.35, maxEndSec: 51.1 },
      { id: 'cw7', label: 'The Warrunner', startSec: 51.6, maxEndSec: 65.25 },
    ],
  },
  pudge: {
    totalDurationSec: 66.5,
    targetStartSec: 0.25,
    targetEndSec: 65.0,
    anchors: [
      { id: 'p1', label: 'The Hook', startSec: 0.25, maxEndSec: 7.0 },
      { id: 'p2', label: 'The Cursed Land', startSec: 7.35, maxEndSec: 16.95 },
      { id: 'p3', label: 'The Butcher Appears', startSec: 17.35, maxEndSec: 25.5 },
      { id: 'p4', label: 'His Endless Work', startSec: 25.9, maxEndSec: 33.25 },
      { id: 'p5', label: 'The Birds and the Blades', startSec: 33.6, maxEndSec: 42.15 },
      { id: 'p6', label: 'Something Darker', startSec: 42.6, maxEndSec: 52.25 },
      { id: 'p7', label: 'The Legend', startSec: 52.7, maxEndSec: 65.0 },
    ],
  },
  enchantress: {
    totalDurationSec: 68.5,
    targetStartSec: 0.3,
    targetEndSec: 67.3,
    anchors: [
      { id: 'e1', label: 'The Hook', startSec: 0.3, maxEndSec: 5.95 },
      { id: 'e2', label: 'Aiushtha', startSec: 6.35, maxEndSec: 16.35 },
      { id: 'e3', label: 'A World in Danger', startSec: 16.8, maxEndSec: 27.45 },
      { id: 'e4', label: 'The Forgotten Creatures', startSec: 27.85, maxEndSec: 37.2 },
      { id: 'e5', label: 'The One Who Listens', startSec: 37.6, maxEndSec: 46.15 },
      { id: 'e6', label: 'More Than Innocence', startSec: 46.55, maxEndSec: 55.85 },
      { id: 'e7', label: 'The Enchantress', startSec: 56.3, maxEndSec: 67.3 },
    ],
  },
  slardar: {
    totalDurationSec: 60.0,
    targetStartSec: 0.35,
    targetEndSec: 56.65,
    anchors: [
      { id: 's1', label: 'The Hook', startSec: 0.35, maxEndSec: 4.95 },
      { id: 's2', label: 'Who Is Slardar', startSec: 5.15, maxEndSec: 12.85 },
      { id: 's3', label: 'Sunken Cities', startSec: 13.15, maxEndSec: 21.85 },
      { id: 's4', label: 'The Thieves', startSec: 22.15, maxEndSec: 30.85 },
      { id: 's5', label: 'The Hunt', startSec: 31.15, maxEndSec: 41.75 },
      { id: 's6', label: 'The Surface', startSec: 42.15, maxEndSec: 50.80 },
      { id: 's7a', label: 'The Secret', startSec: 51.00, maxEndSec: 54.45 },
      { id: 's7b', label: 'Final Line', startSec: 54.65, maxEndSec: 56.85 },
    ],
  },
  bristleback: {
    totalDurationSec: 125.0,
    targetStartSec: 0.4,
    targetEndSec: 123.0,
    anchors: [
      { id: 'b1', label: 'Cold Open Hook', startSec: 0.4, maxEndSec: 6.0 },
      { id: 'b2', label: 'Borders of Slom', startSec: 6.2, maxEndSec: 26.0 },
      { id: 'b3', label: 'Northern Giant', startSec: 26.5, maxEndSec: 46.0 },
      { id: 'b4', label: 'The Fall', startSec: 46.5, maxEndSec: 66.0 },
      { id: 'b5', label: 'Forged in Iron', startSec: 66.5, maxEndSec: 91.0 },
      { id: 'b6', label: 'Standing Back Up', startSec: 91.5, maxEndSec: 116.5 },
      { id: 'b7', label: 'Hero Reveal', startSec: 117.0, maxEndSec: 123.5 },
    ],
  },
  christmas: {
    totalDurationSec: 120.0,
    targetStartSec: 2.0,
    targetEndSec: 114.0,
    anchors: [],
  },
  trailer: {
    totalDurationSec: 109.0,
    targetStartSec: 2.0,
    targetEndSec: 103.0,
    anchors: [],
  },
  extended: {
    totalDurationSec: 600.0,
    targetStartSec: 3.0,
    targetEndSec: 588.0,
    anchors: [],
  },
};

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Parses FFmpeg `silencedetect` stderr into active speech segments.
 * Adds small safety padding around boundaries so consonant attacks/tails are never clipped.
 */
export function parseSilenceDetectOutput(
  stderr: string,
  totalDurationSec: number
): SpeechSegment[] {
  const safeTotal = Math.max(0.1, totalDurationSec);
  const silences: Array<{ start: number; end: number }> = [];

  let openStart: number | null = null;
  const lines = stderr.split(/\r?\n/);

  for (const line of lines) {
    const startMatch = line.match(/silence_start:\s*([0-9]+(?:\.[0-9]+)?)/);
    if (startMatch) {
      openStart = clampNumber(parseFloat(startMatch[1]), 0, safeTotal);
      continue;
    }

    const endMatch = line.match(/silence_end:\s*([0-9]+(?:\.[0-9]+)?)/);
    if (endMatch) {
      const endVal = clampNumber(parseFloat(endMatch[1]), 0, safeTotal);
      const startVal = openStart !== null ? openStart : 0;
      if (endVal > startVal) {
        silences.push({ start: startVal, end: endVal });
      }
      openStart = null;
    }
  }

  if (openStart !== null && openStart < safeTotal) {
    silences.push({ start: openStart, end: safeTotal });
  }

  if (silences.length === 0) {
    return [
      {
        startSec: 0,
        endSec: safeTotal,
        durationSec: safeTotal,
      },
    ];
  }

  const rawSpeech: SpeechSegment[] = [];
  let cursor = 0;

  for (const silence of silences) {
    if (silence.start - cursor > 0.14) {
      rawSpeech.push({
        startSec: cursor,
        endSec: silence.start,
        durationSec: silence.start - cursor,
      });
    }
    cursor = Math.max(cursor, silence.end);
  }

  if (safeTotal - cursor > 0.14) {
    rawSpeech.push({
      startSec: cursor,
      endSec: safeTotal,
      durationSec: safeTotal - cursor,
    });
  }

  if (rawSpeech.length === 0) {
    return [
      {
        startSec: 0,
        endSec: safeTotal,
        durationSec: safeTotal,
      },
    ];
  }

  // Pad each boundary gently by up to 40ms without overlapping neighbors
  const padSec = 0.04;
  return rawSpeech.map((seg, idx) => {
    const prevEnd = idx > 0 ? rawSpeech[idx - 1].endSec : 0;
    const nextStart =
      idx < rawSpeech.length - 1 ? rawSpeech[idx + 1].startSec : safeTotal;
    const startSec = Math.max(prevEnd, seg.startSec - padSec);
    const endSec = Math.min(nextStart, seg.endSec + padSec);
    return {
      startSec,
      endSec,
      durationSec: Math.max(0.05, endSec - startSec),
    };
  });
}

/**
 * Merges adjacent speech segments separated by the shortest pause gaps until
 * `segments.length === targetCount`. Paragraph breaks have longer silences than
 * intra-sentence breaths, so merging smallest gaps first preserves scene boundaries.
 */
export function groupSegmentsToAnchors(
  segments: SpeechSegment[],
  targetCount: number
): SpeechSegment[] {
  if (targetCount <= 0 || segments.length <= targetCount) {
    return segments;
  }

  const working = segments.map((s) => ({ ...s }));
  while (working.length > targetCount) {
    let minGap = Infinity;
    let mergeIdx = 0;

    for (let i = 0; i < working.length - 1; i++) {
      const gap = working[i + 1].startSec - working[i].endSec;
      if (gap < minGap) {
        minGap = gap;
        mergeIdx = i;
      }
    }

    const left = working[mergeIdx];
    const right = working[mergeIdx + 1];
    const merged: SpeechSegment = {
      startSec: left.startSec,
      endSec: right.endSec,
      durationSec: Math.max(0.05, right.endSec - left.startSec),
    };
    working.splice(mergeIdx, 2, merged);
  }

  return working;
}

export interface PlanVoiceSyncInput {
  cut: VideoCutId;
  syncMode?: VoiceSyncMode;
  paceMultiplier?: number;
  offsetSec?: number;
  totalDurationSec: number;
  segments: SpeechSegment[];
}

export function planVoiceSync(input: PlanVoiceSyncInput): VoiceSyncPlan {
  const cfg = CUT_SYNC_CONFIGS[input.cut];
  const syncMode: VoiceSyncMode = input.syncMode ?? 'auto';
  const paceMultiplier = clampNumber(input.paceMultiplier ?? 1.0, 0.75, 1.25);
  const offsetSec = clampNumber(input.offsetSec ?? 0.0, -2.0, 4.0);
  const safeTotal = Math.max(0.2, input.totalDurationSec);

  const segments =
    input.segments.length > 0
      ? input.segments
      : [{ startSec: 0, endSec: safeTotal, durationSec: safeTotal }];

  const speechStart = segments[0].startSec;
  const speechEnd = segments[segments.length - 1].endSec;
  const spokenSpan = Math.max(0.3, speechEnd - speechStart);

  if (syncMode === 'manual') {
    const srcStartSec = offsetSec < 0 ? Math.min(safeTotal - 0.1, Math.abs(offsetSec)) : 0;
    const delayMs = offsetSec > 0 ? Math.round(offsetSec * 1000) : 0;
    const targetStartSec = delayMs / 1000;
    return {
      strategy: 'manual',
      summary: `Manual sync: ${paceMultiplier.toFixed(2)}× pace, ${
        offsetSec >= 0 ? `+${offsetSec.toFixed(1)}s` : `${offsetSec.toFixed(1)}s`
      } offset`,
      effectiveTempo: Number(paceMultiplier.toFixed(3)),
      offsetAppliedSec: Number(offsetSec.toFixed(2)),
      matchedCues: 0,
      placements: [
        {
          targetStartSec,
          targetEndSec: Math.min(cfg.totalDurationSec, targetStartSec + safeTotal / paceMultiplier),
          srcStartSec,
          srcEndSec: safeTotal,
          delayMs,
          tempo: Number(paceMultiplier.toFixed(3)),
        },
      ],
    };
  }

  const anchors = cfg.anchors;
  const canSceneLock =
    anchors.length > 0 &&
    syncMode !== 'tempo-fit' &&
    segments.length >= anchors.length;

  if (canSceneLock) {
    const grouped = groupSegmentsToAnchors(segments, anchors.length);
    const placements: VoicePlacement[] = grouped.map((seg, idx) => {
      const anchor = anchors[idx];
      const nextAnchorStart =
        idx < anchors.length - 1
          ? anchors[idx + 1].startSec
          : cfg.totalDurationSec - 0.5;
      // Leave at least a 120ms breath before the next subtitle cue starts
      const hardMaxEndSec = Math.max(
        anchor.startSec + 0.75,
        Math.min(anchor.maxEndSec, nextAnchorStart - 0.12)
      );
      const windowSec = Math.max(0.75, hardMaxEndSec - anchor.startSec);

      // Fit faster lines (down to 0.84x) and speed up slower lines (up to 1.38x) so cues never overlap
      let baseTempo = 1.0;
      if (seg.durationSec > windowSec) {
        baseTempo = clampNumber(seg.durationSec / windowSec, 1.0, 1.38);
      } else if (seg.durationSec < windowSec * 0.86) {
        baseTempo = clampNumber(seg.durationSec / (windowSec * 0.9), 0.84, 1.0);
      }

      const tempo = Number(
        clampNumber(baseTempo * paceMultiplier, 0.72, 1.48).toFixed(3)
      );
      const targetStartSec = Math.max(0, anchor.startSec + offsetSec);
      const delayMs = Math.round(targetStartSec * 1000);

      // Cap source trim if even at max tempo the clip would spill into the next cue
      const maxAllowedSrcDur = windowSec * tempo;
      const clampedSrcDur = Math.min(seg.durationSec, maxAllowedSrcDur);
      const srcEndSec = Number(
        Math.max(seg.startSec + 0.08, seg.startSec + clampedSrcDur).toFixed(3)
      );
      const fittedOutDur = clampedSrcDur / tempo;
      const targetEndSec = Number((targetStartSec + fittedOutDur).toFixed(3));
      const fadeOutAtSec =
        seg.durationSec > maxAllowedSrcDur && fittedOutDur > 0.25
          ? Number((fittedOutDur - 0.12).toFixed(3))
          : undefined;

      return {
        anchorId: anchor.id,
        anchorLabel: anchor.label,
        targetStartSec: Number(targetStartSec.toFixed(3)),
        targetEndSec,
        srcStartSec: Number(seg.startSec.toFixed(3)),
        srcEndSec,
        delayMs,
        tempo,
        ...(fadeOutAtSec !== undefined ? { fadeOutAtSec } : {}),
      };
    });

    const avgTempo =
      placements.reduce((sum, p) => sum + p.tempo, 0) / placements.length;

    return {
      strategy: 'scene-locked',
      summary: `Synced ${placements.length} spoken lines to scene cues (avg ${avgTempo.toFixed(
        2
      )}× pace)`,
      effectiveTempo: Number(avgTempo.toFixed(3)),
      offsetAppliedSec: Number(offsetSec.toFixed(2)),
      matchedCues: placements.length,
      placements,
    };
  }

  // Fallback or explicit Smooth Tempo Match: trim leading silence, scale cadence to script span
  const targetSpan = Math.max(1.0, cfg.targetEndSec - cfg.targetStartSec);
  const autoTempo =
    spokenSpan < targetSpan * 0.96 || spokenSpan > targetSpan * 1.04
      ? clampNumber(spokenSpan / targetSpan, 0.76, 1.28)
      : 1.0;

  const finalTempo = Number(
    clampNumber(autoTempo * paceMultiplier, 0.72, 1.45).toFixed(3)
  );
  const targetStart = Math.max(0, cfg.targetStartSec + offsetSec);
  const fittedDur = spokenSpan / finalTempo;

  return {
    strategy: 'tempo-fit',
    summary: `Synchronized voice span (${spokenSpan.toFixed(
      1
    )}s → ${fittedDur.toFixed(1)}s at ${finalTempo.toFixed(
      2
    )}× pace) starting at ${targetStart.toFixed(2)}s`,
    effectiveTempo: finalTempo,
    offsetAppliedSec: Number(offsetSec.toFixed(2)),
    matchedCues: anchors.length > 0 ? 1 : 0,
    placements: [
      {
        targetStartSec: Number(targetStart.toFixed(3)),
        targetEndSec: Number((targetStart + fittedDur).toFixed(3)),
        srcStartSec: Number(speechStart.toFixed(3)),
        srcEndSec: Number(speechEnd.toFixed(3)),
        delayMs: Math.round(targetStart * 1000),
        tempo: finalTempo,
      },
    ],
  };
}

/**
 * Builds the FFmpeg filtergraph segment that transforms input stream `[1:a]` into
 * loudness-normalized, scene-synchronized `[voice]` ready for mixing over `[bed]`.
 *
 * CRITICAL ORDERING:
 * `atrim` + `asetpts=PTS-STARTPTS` run FIRST on raw `[1:a]` timestamps so `silencedetect`
 * cut points remain sample-accurate without single-pass `loudnorm` lookahead shift.
 */
export function buildVoiceSyncFilterChain(plan: VoiceSyncPlan): string {
  const voiceBusMaster =
    'highpass=f=80,lowpass=f=13500,acompressor=threshold=-20dB:ratio=3:attack=8:release=180,loudnorm=I=-14:TP=-3:LRA=5,aresample=48000:first_pts=0,aformat=sample_rates=48000:channel_layouts=stereo,alimiter=limit=-13.2dB:attack=5:release=120:level=disabled[voice]';

  const buildPlacementOps = (p: VoicePlacement): string[] => {
    const ops = [
      `atrim=start=${p.srcStartSec.toFixed(3)}:end=${p.srcEndSec.toFixed(3)}`,
      'asetpts=PTS-STARTPTS',
      'aresample=48000',
      'aformat=sample_rates=48000:channel_layouts=stereo',
      'afade=t=in:st=0:d=0.012',
    ];
    if (Math.abs(p.tempo - 1.0) > 0.005) {
      ops.push(`atempo=${p.tempo.toFixed(3)}`);
    }
    if (p.fadeOutAtSec !== undefined && p.fadeOutAtSec > 0.05) {
      ops.push(`afade=t=out:st=${p.fadeOutAtSec.toFixed(3)}:d=0.12`);
    }
    if (p.delayMs > 0) {
      ops.push(`adelay=${p.delayMs}|${p.delayMs}`);
    }
    return ops;
  };

  if (plan.placements.length === 1) {
    const ops = [...buildPlacementOps(plan.placements[0]), voiceBusMaster];
    return `[1:a]${ops.join(',')}`;
  }

  const count = plan.placements.length;
  const splitLabels = Array.from({ length: count }, (_, i) => `[vs${i}]`).join('');
  const lines: string[] = [
    `[1:a]aresample=48000,aformat=sample_rates=48000:channel_layouts=stereo,asplit=${count}${splitLabels}`,
  ];

  const mixInputs: string[] = [];
  plan.placements.forEach((p, idx) => {
    const ops = buildPlacementOps(p);
    lines.push(`[vs${idx}]${ops.join(',')}[va${idx}]`);
    mixInputs.push(`[va${idx}]`);
  });

  lines.push(
    `${mixInputs.join('')}amix=inputs=${count}:duration=longest:normalize=0,${voiceBusMaster}`
  );

  return lines.join(';');
}
