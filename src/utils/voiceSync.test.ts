import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERATED_VIDEOS, buildSrtSubtitles } from './generatedVideos';
import {
  CUT_SYNC_CONFIGS,
  buildVoiceSyncFilterChain,
  clearCutVoiceState,
  createInitialVoiceStateMap,
  groupSegmentsToAnchors,
  parseSilenceDetectOutput,
  planVoiceSync,
  prepareNewVoiceUploadState,
  updateCutVoiceState,
} from './voiceSync';

test('parseSilenceDetectOutput extracts clean padded speech segments around silences', () => {
  const stderr = `
[silencedetect @ 0x1] silence_start: 0
[silencedetect @ 0x1] silence_end: 0.40 | silence_duration: 0.40
[silencedetect @ 0x1] silence_start: 4.10
[silencedetect @ 0x1] silence_end: 4.80 | silence_duration: 0.70
[silencedetect @ 0x1] silence_start: 9.50
[silencedetect @ 0x1] silence_end: 12.00 | silence_duration: 2.50
`;
  const segs = parseSilenceDetectOutput(stderr, 12.0);
  assert.equal(segs.length, 2);
  assert.ok(segs[0].startSec >= 0.35 && segs[0].startSec <= 0.4);
  assert.ok(segs[0].endSec >= 4.1 && segs[0].endSec <= 4.15);
  assert.ok(segs[1].startSec >= 4.75 && segs[1].startSec <= 4.8);
  assert.ok(segs[1].endSec >= 9.5 && segs[1].endSec <= 9.55);
});

test('groupSegmentsToAnchors merges shortest intra-sentence breaths while preserving longer scene gaps', () => {
  const segments = [
    { startSec: 0.2, endSec: 3.4, durationSec: 3.2 },
    // Long 0.8s paragraph pause
    { startSec: 4.2, endSec: 6.0, durationSec: 1.8 },
    // Short 0.2s intra-paragraph breath (should be merged first)
    { startSec: 6.2, endSec: 8.1, durationSec: 1.9 },
    // Long 0.9s paragraph pause
    { startSec: 9.0, endSec: 12.5, durationSec: 3.5 },
  ];

  const grouped = groupSegmentsToAnchors(segments, 3);
  assert.equal(grouped.length, 3);
  assert.equal(grouped[0].startSec, 0.2);
  assert.equal(grouped[1].startSec, 4.2);
  assert.equal(grouped[1].endSec, 8.1);
  assert.equal(grouped[2].startSec, 9.0);
});

test('planVoiceSync locks 8 Slardar cues to exact scene timestamps when paragraph pauses exist', () => {
  // Simulate a fast ElevenLabs track finishing in ~41 seconds instead of 56.6s
  const segments = [
    { startSec: 0.1, endSec: 3.4, durationSec: 3.3 },
    { startSec: 4.1, endSec: 7.4, durationSec: 3.3 },
    { startSec: 8.1, endSec: 12.8, durationSec: 4.7 },
    { startSec: 13.5, endSec: 19.2, durationSec: 5.7 },
    { startSec: 19.9, endSec: 24.4, durationSec: 4.5 },
    { startSec: 25.1, endSec: 30.2, durationSec: 5.1 },
    { startSec: 30.9, endSec: 35.4, durationSec: 4.5 },
    { startSec: 36.1, endSec: 37.6, durationSec: 1.5 },
  ];

  const plan = planVoiceSync({
    cut: 'slardar',
    syncMode: 'auto',
    totalDurationSec: 38.0,
    segments,
  });

  assert.equal(plan.strategy, 'scene-locked');
  assert.equal(plan.matchedCues, 8);
  assert.equal(plan.placements.length, 8);
  assert.equal(plan.placements[0].delayMs, 350);
  assert.equal(plan.placements[1].delayMs, 5150);
  assert.equal(plan.placements[4].delayMs, 31150);
  assert.equal(plan.placements[7].delayMs, 54650);
  assert.ok(plan.effectiveTempo < 1.0);
});

test('planVoiceSync slows down continuous fast voiceover cleanly via tempo-fit fallback', () => {
  const plan = planVoiceSync({
    cut: 'slardar',
    syncMode: 'auto',
    totalDurationSec: 45.0,
    segments: [{ startSec: 0.5, endSec: 44.5, durationSec: 44.0 }],
  });

  assert.equal(plan.strategy, 'tempo-fit');
  assert.equal(plan.placements.length, 1);
  assert.equal(plan.placements[0].delayMs, 350);
  // 44.0s / 56.3s ~= 0.782x
  assert.ok(plan.effectiveTempo > 0.75 && plan.effectiveTempo < 0.85);
});

test('buildVoiceSyncFilterChain emits valid asplit + amix chain for multi-cue sync', () => {
  const plan = planVoiceSync({
    cut: 'slardar',
    syncMode: 'auto',
    totalDurationSec: 40.0,
    segments: Array.from({ length: 8 }, (_, i) => ({
      startSec: i * 5 + 0.2,
      endSec: i * 5 + 4.0,
      durationSec: 3.8,
    })),
  });

  const filter = buildVoiceSyncFilterChain(plan);
  assert.ok(filter.includes('asplit=8'));
  assert.ok(filter.includes('amix=inputs=8:duration=longest:normalize=0'));
  assert.ok(filter.endsWith('[voice]'));
  assert.ok(filter.includes('adelay=54650|54650'));
});

test('planVoiceSync locks 8 Slark cues to Dark Reef scene timestamps', () => {
  const segments = Array.from({ length: 8 }, (_, i) => ({
    startSec: i * 4.8 + 0.15,
    endSec: i * 4.8 + 3.6,
    durationSec: 3.45,
  }));

  const plan = planVoiceSync({
    cut: 'slark',
    syncMode: 'auto',
    totalDurationSec: 39.0,
    segments,
  });

  assert.equal(plan.strategy, 'scene-locked');
  assert.equal(plan.matchedCues, 8);
  assert.equal(plan.placements[0].delayMs, 350);
  assert.equal(plan.placements[3].delayMs, 20150);
  assert.equal(plan.placements[4].delayMs, 32250);
  assert.equal(plan.placements[7].delayMs, 54350);
});

test('per-cut voice state isolates Slardar and Slark uploads, pace trims, and mixed outputs', () => {
  let state = createInitialVoiceStateMap<string>();
  state = updateCutVoiceState(state, 'slardar', {
    voiceFile: 'slardar-file',
    voiceFileName: 'slardar_voice.mp3',
    pace: 0.92,
    mixedVideo: {
      cut: 'slardar',
      previewUrl: '/api/mixed-video/1111111111111111?inline=1',
      downloadUrl: '/api/mixed-video/1111111111111111',
      filename: 'calm-companion-slardar-voiced-ready.mp4',
      bytes: 11800000,
      syncSummary: 'Synced 8 lines',
    },
  });

  assert.equal(state.slark.voiceFile, null);
  assert.equal(state.slark.voiceFileName, '');
  assert.equal(state.slark.pace, 1.0);
  assert.equal(state.slark.mixedVideo, null);

  state = updateCutVoiceState(state, 'slark', {
    voiceFile: 'slark-file',
    voiceFileName: 'slark_voice.mp3',
    offset: 0.2,
    mixedVideo: {
      cut: 'slark',
      previewUrl: '/api/mixed-video/2222222222222222?inline=1',
      downloadUrl: '/api/mixed-video/2222222222222222',
      filename: 'calm-companion-slark-voiced-ready.mp4',
      bytes: 11050000,
    },
  });

  assert.equal(state.slardar.voiceFileName, 'slardar_voice.mp3');
  assert.equal(state.slardar.mixedVideo?.filename, 'calm-companion-slardar-voiced-ready.mp4');
  assert.equal(state.slark.voiceFileName, 'slark_voice.mp3');
  assert.equal(state.slark.mixedVideo?.filename, 'calm-companion-slark-voiced-ready.mp4');
});

test('uploading a new voice strictly clears prior mixedVideo and clearCutVoiceState wipes voice completely', () => {
  let state = createInitialVoiceStateMap<string>();
  state = updateCutVoiceState(state, 'slark', {
    voiceFile: 'old-slardar-voice',
    voiceFileName: 'slardar_wrong.mp3',
    voicePreviewUrl: 'blob:old',
    voiceBytes: 50000,
    mixedVideo: {
      cut: 'slark',
      previewUrl: '/api/mixed-video/aaaaaaaaaaaaaaaa?inline=1',
      downloadUrl: '/api/mixed-video/aaaaaaaaaaaaaaaa',
      filename: 'calm-companion-slark-voiced-ready.mp4',
      bytes: 10982114,
    },
  });

  // Upload a new voice to Slark: old mixedVideo must be dropped immediately before re-mixing finishes
  state = prepareNewVoiceUploadState(
    state,
    'slark',
    'new-slark-voice',
    'slark_new.mp3',
    64000,
    'blob:new'
  );
  assert.equal(state.slark.voiceFile, 'new-slark-voice');
  assert.equal(state.slark.voiceFileName, 'slark_new.mp3');
  assert.equal(state.slark.voicePreviewUrl, 'blob:new');
  assert.equal(state.slark.mixing, true);
  assert.equal(state.slark.mixedVideo, null);

  // Clearing voice removes file, previewUrl, and mixedVideo cleanly while keeping sync settings
  state = updateCutVoiceState(state, 'slark', { pace: 0.94 });
  state = clearCutVoiceState(state, 'slark');
  assert.equal(state.slark.voiceFile, null);
  assert.equal(state.slark.voiceFileName, '');
  assert.equal(state.slark.voicePreviewUrl, '');
  assert.equal(state.slark.mixedVideo, null);
  assert.equal(state.slark.pace, 0.94);
});

test('generated lore scripts include ElevenLabs prompts and break cues matching scene anchors', () => {
  for (const cut of [
    'slark',
    'slark-cut',
    'night-stalker',
    'centaur-warrunner',
    'pudge',
    'enchantress',
    'slardar',
    'bristleback',
  ] as const) {
    const spec = GENERATED_VIDEOS.find((v) => v.cut === cut);
    assert.ok(spec, `Missing spec for ${cut}`);
    assert.ok(spec.elevenLabsPrompt && spec.elevenLabsPrompt.length > 40);
    assert.ok(spec.script && spec.script.length > 100);
    const cueChunks = spec.script
      .split(/<break[^>]*\/>/g)
      .map((s) => s.trim())
      .filter(Boolean);
    assert.equal(
      cueChunks.length,
      CUT_SYNC_CONFIGS[cut].anchors.length,
      `${cut} script cue chunks (${cueChunks.length}) must match ${CUT_SYNC_CONFIGS[cut].anchors.length} anchors`
    );
    assert.ok(spec.cues && spec.cues.length === CUT_SYNC_CONFIGS[cut].anchors.length);
    spec.cues.forEach((cue, idx) => {
      const anchor = CUT_SYNC_CONFIGS[cut].anchors[idx];
      assert.equal(cue.id, anchor.id);
      assert.equal(cue.startSec, anchor.startSec);
    });
    const srt = buildSrtSubtitles(spec.cues);
    assert.ok(srt.includes('00:00:00,'));
    assert.ok(srt.includes(' --> '));
  }
});

test('planVoiceSync guarantees zero overlap between consecutive scene cues even on very slow speech', () => {
  // Cue 0 speaks for 9.5s inside a 4.6s window (0.35 -> 4.95, next cue at 5.20)
  const segments = [
    { startSec: 0.1, endSec: 9.6, durationSec: 9.5 },
    { startSec: 10.2, endSec: 16.0, durationSec: 5.8 },
    { startSec: 16.6, endSec: 21.0, durationSec: 4.4 },
    { startSec: 21.6, endSec: 29.0, durationSec: 7.4 },
    { startSec: 29.6, endSec: 36.0, durationSec: 6.4 },
    { startSec: 36.6, endSec: 43.0, durationSec: 6.4 },
    { startSec: 43.6, endSec: 46.0, durationSec: 2.4 },
    { startSec: 46.6, endSec: 48.8, durationSec: 2.2 },
  ];

  const plan = planVoiceSync({
    cut: 'slark',
    syncMode: 'auto',
    totalDurationSec: 50.0,
    segments,
  });

  assert.equal(plan.strategy, 'scene-locked');
  for (let i = 0; i < plan.placements.length - 1; i++) {
    const curr = plan.placements[i];
    const next = plan.placements[i + 1];
    assert.ok(
      curr.targetEndSec <= next.targetStartSec - 0.1,
      `Cue ${i} end (${curr.targetEndSec}) overlaps cue ${i + 1} start (${next.targetStartSec})`
    );
  }
  assert.ok(plan.placements[0].fadeOutAtSec !== undefined);
});

test('buildVoiceSyncFilterChain trims raw timestamps BEFORE loudnorm to prevent lookahead shift', () => {
  const plan = planVoiceSync({
    cut: 'slardar',
    syncMode: 'auto',
    totalDurationSec: 40.0,
    segments: Array.from({ length: 8 }, (_, i) => ({
      startSec: i * 5 + 0.2,
      endSec: i * 5 + 4.0,
      durationSec: 3.8,
    })),
  });

  const filter = buildVoiceSyncFilterChain(plan);
  const firstAtrimIdx = filter.indexOf('atrim=');
  const loudnormIdx = filter.indexOf('loudnorm=');
  assert.ok(firstAtrimIdx > 0 && loudnormIdx > firstAtrimIdx);
});
