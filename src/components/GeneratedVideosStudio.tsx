import React, { useEffect, useRef, useState } from 'react';
import { Download, Play, Trash2, Upload } from 'lucide-react';
import { formatFileSize } from '../utils/channelKit';
import {
  GENERATED_VIDEOS,
  GeneratedVideoSpec,
  buildSrtSubtitles,
  formatCueTimestamp,
} from '../utils/generatedVideos';
import {
  CutVoiceState,
  VideoCutId,
  VoiceSyncMode,
  VoiceSyncPlan,
  clearCutVoiceState,
  prepareNewVoiceUploadState,
  updateCutVoiceState,
} from '../utils/voiceSync';
import { CopyButton } from './CopyButton';

interface GeneratedVideosStudioProps {
  voiceByCut: Record<VideoCutId, CutVoiceState>;
  onUpdateVoiceByCut: React.Dispatch<
    React.SetStateAction<Record<VideoCutId, CutVoiceState>>
  >;
}

export const GeneratedVideosStudio: React.FC<GeneratedVideosStudioProps> = ({
  voiceByCut,
  onUpdateVoiceByCut,
}) => {
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [playbackTimeByCut, setPlaybackTimeByCut] = useState<Record<VideoCutId, number>>({
    slark: 0,
    'slark-cut': 0,
    'night-stalker': 0,
    'centaur-warrunner': 0,
    pudge: 0,
    enchantress: 0,
    slardar: 0,
    bristleback: 0,
    christmas: 0,
    trailer: 0,
    extended: 0,
  });
  const fileInputRefs = useRef<Partial<Record<VideoCutId, HTMLInputElement | null>>>({});
  const videoElementRefs = useRef<Partial<Record<VideoCutId, HTMLVideoElement | null>>>({});
  const uploadSeqRef = useRef<Record<VideoCutId, number>>({
    slark: 0,
    'slark-cut': 0,
    'night-stalker': 0,
    'centaur-warrunner': 0,
    pudge: 0,
    enchantress: 0,
    slardar: 0,
    bristleback: 0,
    christmas: 0,
    trailer: 0,
    extended: 0,
  });
  const previewUrlsRef = useRef<Partial<Record<VideoCutId, string>>>({});

  useEffect(() => {
    const urlsMap = previewUrlsRef.current;
    return () => {
      for (const url of Object.values(urlsMap)) {
        if (url) URL.revokeObjectURL(url);
      }
    };
  }, []);

  const notifyStatus = (message: string) => {
    setStatusMessage(message);
    setTimeout(() => setStatusMessage(''), 3200);
  };

  const revokeCutPreviewUrl = (cut: VideoCutId) => {
    const existing = previewUrlsRef.current[cut];
    if (existing) {
      URL.revokeObjectURL(existing);
      delete previewUrlsRef.current[cut];
    }
  };

  const handleClearVoice = async (video: GeneratedVideoSpec) => {
    const targetCut = video.cut;
    uploadSeqRef.current[targetCut] += 1;
    revokeCutPreviewUrl(targetCut);
    onUpdateVoiceByCut((prev) => clearCutVoiceState(prev, targetCut));
    try {
      await fetch(`/api/mixed-video/cut/${targetCut}`, { method: 'DELETE' });
    } catch {
      // Ignore network errors when clearing temp cache
    }
    notifyStatus(`${video.shortLabel}: Cleared uploaded voiceover and restored base score.`);
  };

  const runVoiceMix = async (
    video: GeneratedVideoSpec,
    file: File,
    isFreshUpload: boolean,
    mode = voiceByCut[video.cut].syncMode,
    pace = voiceByCut[video.cut].pace,
    offset = voiceByCut[video.cut].offset
  ) => {
    const targetCut = video.cut;
    const seq = ++uploadSeqRef.current[targetCut];

    let nextPreviewUrl = voiceByCut[targetCut].voicePreviewUrl;
    if (isFreshUpload || !nextPreviewUrl) {
      revokeCutPreviewUrl(targetCut);
      nextPreviewUrl = URL.createObjectURL(file);
      previewUrlsRef.current[targetCut] = nextPreviewUrl;
    }

    onUpdateVoiceByCut((prev) =>
      prepareNewVoiceUploadState(
        prev,
        targetCut,
        file,
        file.name,
        file.size,
        nextPreviewUrl
      )
    );

    try {
      const params = new URLSearchParams({
        cut: targetCut,
        syncMode: mode,
        pace: pace.toFixed(2),
        offset: offset.toFixed(2),
      });
      const res = await fetch(`/api/mix-voiceover?${params.toString()}`, {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        body: file,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not mix voiceover.');
      }

      // Discard stale response if user already uploaded another file or cleared this cut
      if (uploadSeqRef.current[targetCut] !== seq) {
        return;
      }

      if (data.cut && data.cut !== targetCut) {
        throw new Error(`Cut mismatch (${data.cut} !== ${targetCut}).`);
      }

      const syncPlan = data.syncPlan as VoiceSyncPlan | undefined;
      const syncSummary: string | undefined = syncPlan?.summary;
      onUpdateVoiceByCut((prev) =>
        updateCutVoiceState(prev, targetCut, {
          mixedVideo: {
            cut: targetCut,
            previewUrl: data.previewUrl,
            downloadUrl: data.downloadUrl,
            filename: data.filename,
            bytes: data.bytes,
            voiceSha256: data.voiceSha256,
            syncSummary,
            syncPlan,
          },
        })
      );
      notifyStatus(
        `${video.shortLabel}: ${syncSummary ? `${syncSummary} · ` : ''}Mixed "${file.name}" over ${video.bedLabel} (${formatFileSize(data.bytes)})`
      );
    } catch (err) {
      if (uploadSeqRef.current[targetCut] !== seq) {
        return;
      }
      onUpdateVoiceByCut((prev) =>
        updateCutVoiceState(prev, targetCut, {
          error: err instanceof Error ? err.message : 'Voiceover mixing failed.',
          mixedVideo: null,
        })
      );
    } finally {
      if (uploadSeqRef.current[targetCut] === seq) {
        onUpdateVoiceByCut((prev) =>
          updateCutVoiceState(prev, targetCut, {
            mixing: false,
          })
        );
      }
    }
  };

  const scrollToSection = (cut: VideoCutId) => {
    const el = document.getElementById(`video-section-${cut}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSeekCue = (cut: VideoCutId, startSec: number) => {
    const videoEl = videoElementRefs.current[cut];
    if (!videoEl) return;
    videoEl.currentTime = startSec;
    setPlaybackTimeByCut((prev) => ({ ...prev, [cut]: startSec }));
    void videoEl.play().catch(() => {});
  };

  const handleDownloadSrt = (video: GeneratedVideoSpec) => {
    if (!video.cues || video.cues.length === 0) return;
    const srtContent = buildSrtSubtitles(video.cues);
    const blob = new Blob([srtContent], { type: 'application/x-subrip;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${video.cut}-synced-subtitles.srt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notifyStatus(`Downloaded timed captions (${video.cut}-synced-subtitles.srt)`);
  };

  return (
    <div aria-labelledby="generated-videos-heading" className="space-y-8">
      {/* Page Intro & Quick Jump Navigation */}
      <div className="space-y-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono tracking-wider text-[#A4AAB5]">
            GENERATED VIDEOS
          </p>
          <h1
            id="generated-videos-heading"
            className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F3EDE2]"
          >
            Mastered Videos — Separate Sections
          </h1>
          <p className="text-sm sm:text-base text-[#A4AAB5] leading-relaxed">
            Each generated video has its own independent preview player, download file, narration script, and isolated ElevenLabs voiceover mixer.
          </p>
        </div>

        <nav
          aria-label="Jump to generated video section"
          className="flex flex-wrap items-center gap-2"
        >
          {GENERATED_VIDEOS.map((video) => (
            <button
              key={video.cut}
              type="button"
              onClick={() => scrollToSection(video.cut)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#12141A] border border-[#E2B76E]/20 text-[#E2B76E] hover:bg-[#181B24] transition-colors whitespace-nowrap shrink-0"
            >
              {video.indexLabel}. {video.shortLabel}
            </button>
          ))}
        </nav>
      </div>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="px-4 py-3 rounded-lg bg-[#12141A] border border-[#E2B76E]/35 text-xs font-medium text-[#E2B76E]"
        >
          {statusMessage}
        </div>
      )}

      {/* Independent Section Per Generated Video */}
      <div className="space-y-8">
        {GENERATED_VIDEOS.map((video) => {
          const cutVoice = voiceByCut[video.cut];
          const activeMixed = cutVoice.mixedVideo;
          const previewSrc = activeMixed
            ? activeMixed.previewUrl
            : `/assets/${video.baseFilename}`;
          const downloadHref = activeMixed
            ? activeMixed.downloadUrl
            : `/api/download/${video.baseFilename}`;
          const downloadName = activeMixed
            ? activeMixed.filename
            : video.baseFilename;
          const sizeLabel = activeMixed
            ? formatFileSize(activeMixed.bytes)
            : video.exactBytes
            ? formatFileSize(video.exactBytes)
            : video.fallbackSizeLabel ?? 'Ready';
          const isVertical = video.aspect === 'vertical';

          return (
            <section
              key={video.cut}
              id={`video-section-${video.cut}`}
              data-testid={`video-section-${video.cut}`}
              aria-labelledby={`video-title-${video.cut}`}
              className="scroll-mt-24 p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-5"
            >
              {/* Section Header + Direct Download */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A4AAB5]">
                    <span>{video.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{isVertical ? 'Vertical 9:16' : 'Widescreen 16:9'}</span>
                  </div>
                  <h2
                    id={`video-title-${video.cut}`}
                    className="text-lg sm:text-xl font-semibold text-[#F3EDE2]"
                  >
                    {video.indexLabel}. {video.heading}
                  </h2>
                  <p
                    data-testid={`video-specs-${video.cut}`}
                    className="text-xs font-mono text-[#A4AAB5] tabular-nums"
                  >
                    {video.specsLine} · {sizeLabel} MP4
                  </p>
                </div>

                <a
                  href={downloadHref}
                  download={downloadName}
                  data-testid={`video-download-link-${video.cut}`}
                  onClick={() =>
                    notifyStatus(`Downloading ${downloadName} (${sizeLabel})`)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E2B76E] text-[#0D0F14] hover:bg-[#F3EDE2] transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {activeMixed
                      ? `Download Voice-Mixed MP4 (${sizeLabel})`
                      : `Download MP4 (${sizeLabel})`}
                  </span>
                </a>
              </div>

              {/* Media Player + Independent Details / Voiceover Mixer */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className={isVertical ? 'lg:col-span-5 space-y-2' : 'lg:col-span-6 space-y-2'}>
                  <div
                    className={
                      isVertical
                        ? 'rounded-lg overflow-hidden bg-[#0D0F14] flex items-center justify-center p-4'
                        : 'rounded-lg overflow-hidden bg-[#0D0F14]'
                    }
                  >
                    <video
                      ref={(el) => {
                        videoElementRefs.current[video.cut] = el;
                      }}
                      key={`${video.cut}:${previewSrc}`}
                      controls
                      preload="metadata"
                      playsInline
                      poster={video.posterSrc}
                      src={previewSrc}
                      data-testid={`video-player-${video.cut}`}
                      onTimeUpdate={(e) => {
                        const t = e.currentTarget.currentTime;
                        setPlaybackTimeByCut((prev) =>
                          Math.abs((prev[video.cut] ?? 0) - t) >= 0.08
                            ? { ...prev, [video.cut]: t }
                            : prev
                        );
                      }}
                      onSeeked={(e) => {
                        const t = e.currentTarget.currentTime;
                        setPlaybackTimeByCut((prev) => ({ ...prev, [video.cut]: t }));
                      }}
                      className={
                        isVertical
                          ? 'w-full max-w-[320px] aspect-[9/16] rounded block bg-black'
                          : 'w-full aspect-video block bg-black'
                      }
                    />
                  </div>
                  <p
                    data-testid={`video-audio-source-${video.cut}`}
                    className="text-[11px] font-mono text-[#A4AAB5]"
                  >
                    {cutVoice.mixing
                      ? `Mixing "${cutVoice.voiceFileName}" into ${video.shortLabel}...`
                      : activeMixed
                      ? `Active Audio: Your Voice (${cutVoice.voiceFileName}) + ${video.bedLabel}`
                      : video.hasEmbeddedVoice
                      ? `Active Audio: 7 Synced Voice Tracks + ${video.bedLabel}`
                      : `Active Audio: Base ${video.bedLabel} only (no voiceover mixed)`}
                  </p>
                </div>

                <div
                  className={
                    isVertical ? 'lg:col-span-7 space-y-5' : 'lg:col-span-6 space-y-5'
                  }
                >
                  {/* Mastering Notes */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-medium text-[#E2B76E]">
                      {video.masteringTitle}
                    </h3>
                    <ul className="text-xs text-[#A4AAB5] space-y-1.5 leading-relaxed">
                      {video.highlights.map((item) => (
                        <li key={item.label}>
                          • <strong className="text-[#F3EDE2]">{item.label}:</strong>{' '}
                          {item.detail}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Isolated Voiceover Mixer for This Specific Video */}
                  <div className="pt-4 border-t border-[#E2B76E]/12 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#E2B76E]">
                        {video.voicePromptLabel}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {video.elevenLabsPrompt && (
                          <CopyButton
                            text={video.elevenLabsPrompt}
                            label="Copy Voice Prompt"
                            ariaLabel={`Copy ElevenLabs voice prompt for ${video.shortLabel}`}
                          />
                        )}
                        {video.script && (
                          <CopyButton
                            text={video.script}
                            label={`Copy ${video.shortLabel} Script`}
                            ariaLabel={`Copy ${video.shortLabel} cue-synced narration script for ElevenLabs`}
                          />
                        )}
                        {(activeMixed || cutVoice.voiceFile) && (
                          <button
                            type="button"
                            data-testid={`voice-clear-btn-${video.cut}`}
                            onClick={() => void handleClearVoice(video)}
                            className="inline-flex items-center gap-1 text-[11px] text-[#A4AAB5] hover:text-[#F3EDE2] underline whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>Clear {video.shortLabel} Voice</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {video.elevenLabsPrompt && (
                      <div
                        data-testid={`elevenlabs-prompt-box-${video.cut}`}
                        className="p-3 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 space-y-1.5"
                      >
                        <p className="text-[11px] font-medium text-[#E2B76E]">
                          ElevenLabs Voice Prompt &amp; Settings
                        </p>
                        <p className="text-[11px] text-[#F3EDE2]/90 leading-relaxed">
                          {video.elevenLabsPrompt}
                        </p>
                        {video.elevenLabsSettings && (
                          <p className="text-[10px] font-mono text-[#A4AAB5]">
                            {video.elevenLabsSettings}
                          </p>
                        )}
                      </div>
                    )}

                    <p className="text-[11px] text-[#A4AAB5] leading-relaxed">
                      Aligns your <strong className="text-[#F3EDE2]">{video.shortLabel}</strong> narration to scene cues at <strong className="text-[#F3EDE2]">-14 dB</strong> over the <strong className="text-[#F3EDE2]">-30 dB</strong> {video.bedLabel} bed (peaks &lt; -12 dB). Uploading a new file replaces any previous track immediately.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor={`voice-sync-mode-${video.cut}`}
                          className="block text-[11px] font-medium text-[#E2B76E] mb-1"
                        >
                          Sync Mode
                        </label>
                        <select
                          id={`voice-sync-mode-${video.cut}`}
                          value={cutVoice.syncMode}
                          onChange={(e) => {
                            const nextMode = e.target.value as VoiceSyncMode;
                            onUpdateVoiceByCut((prev) =>
                              updateCutVoiceState(prev, video.cut, {
                                syncMode: nextMode,
                              })
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded bg-[#0D0F14] border border-[#E2B76E]/20 text-xs text-[#F3EDE2] focus:outline-none focus:border-[#E2B76E]"
                        >
                          <option value="auto">Auto Sync to Cues</option>
                          <option value="tempo-fit">Smooth Tempo Stretch</option>
                          <option value="manual">Manual Pace &amp; Offset</option>
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <label
                            htmlFor={`voice-pace-${video.cut}`}
                            className="text-[#A4AAB5]"
                          >
                            Pace Trim
                          </label>
                          <span className="font-mono text-[#E2B76E] tabular-nums">
                            {cutVoice.pace.toFixed(2)}×
                          </span>
                        </div>
                        <input
                          id={`voice-pace-${video.cut}`}
                          type="range"
                          min="0.75"
                          max="1.25"
                          step="0.02"
                          value={cutVoice.pace}
                          onChange={(e) => {
                            const nextPace = parseFloat(e.target.value);
                            onUpdateVoiceByCut((prev) =>
                              updateCutVoiceState(prev, video.cut, {
                                pace: nextPace,
                              })
                            );
                          }}
                          className="w-full accent-[#E2B76E]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <label
                            htmlFor={`voice-offset-${video.cut}`}
                            className="text-[#A4AAB5]"
                          >
                            Start Offset
                          </label>
                          <span className="font-mono text-[#E2B76E] tabular-nums">
                            {cutVoice.offset >= 0
                              ? `+${cutVoice.offset.toFixed(1)}s`
                              : `${cutVoice.offset.toFixed(1)}s`}
                          </span>
                        </div>
                        <input
                          id={`voice-offset-${video.cut}`}
                          type="range"
                          min="-2.0"
                          max="4.0"
                          step="0.1"
                          value={cutVoice.offset}
                          onChange={(e) => {
                            const nextOffset = parseFloat(e.target.value);
                            onUpdateVoiceByCut((prev) =>
                              updateCutVoiceState(prev, video.cut, {
                                offset: nextOffset,
                              })
                            );
                          }}
                          className="w-full accent-[#E2B76E]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={(el) => {
                          fileInputRefs.current[video.cut] = el;
                        }}
                        id={`voice-upload-input-${video.cut}`}
                        data-testid={`voice-upload-input-${video.cut}`}
                        type="file"
                        accept="audio/*"
                        disabled={cutVoice.mixing}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            void runVoiceMix(video, file, true);
                          }
                        }}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={cutVoice.mixing}
                        onClick={() => fileInputRefs.current[video.cut]?.click()}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#181B24] text-[#E2B76E] border border-[#E2B76E]/25 hover:bg-[#212531] disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {cutVoice.mixing
                            ? `Mixing New ${video.shortLabel} Voice...`
                            : cutVoice.voiceFileName
                            ? `Replace ${video.shortLabel} Voice`
                            : `Upload ${video.shortLabel} Voiceover`}
                        </span>
                      </button>

                      {cutVoice.voiceFile && (
                        <button
                          type="button"
                          disabled={cutVoice.mixing}
                          onClick={() =>
                            cutVoice.voiceFile &&
                            void runVoiceMix(video, cutVoice.voiceFile, false)
                          }
                          className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#E2B76E] text-[#0D0F14] hover:bg-[#F3EDE2] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                        >
                          {cutVoice.mixing
                            ? 'Syncing...'
                            : `Re-Sync ${video.shortLabel} Voice`}
                        </button>
                      )}
                    </div>

                    {cutVoice.voicePreviewUrl && (
                      <div
                        data-testid={`voice-raw-preview-${video.cut}`}
                        className="p-3 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-[#F3EDE2]">
                            Uploaded Voice File: {cutVoice.voiceFileName}
                          </span>
                          <span className="font-mono text-[#A4AAB5] tabular-nums">
                            {formatFileSize(cutVoice.voiceBytes)}
                          </span>
                        </div>
                        <audio
                          key={cutVoice.voicePreviewUrl}
                          controls
                          src={cutVoice.voicePreviewUrl}
                          data-testid={`voice-raw-audio-${video.cut}`}
                          className="w-full h-9"
                        />
                      </div>
                    )}

                    {activeMixed?.syncSummary && (
                      <p
                        data-testid={`voice-sync-summary-${video.cut}`}
                        className="text-[11px] text-[#E2B76E] bg-[#0D0F14] border border-[#E2B76E]/20 rounded px-2.5 py-1.5"
                      >
                        {video.shortLabel}: {activeMixed.syncSummary}
                      </p>
                    )}

                    {cutVoice.error && (
                      <p className="text-xs text-amber-300" role="alert">
                        {cutVoice.error}
                      </p>
                    )}

                    {video.cues && video.cues.length > 0 && (
                      <div
                        data-testid={`script-cue-timeline-${video.cut}`}
                        className="pt-3 border-t border-[#E2B76E]/10 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-[#E2B76E]">
                            Synchronized Script &amp; Scene Cues ({video.cues.length} lines)
                          </span>
                          <button
                            type="button"
                            data-testid={`download-srt-btn-${video.cut}`}
                            onClick={() => handleDownloadSrt(video)}
                            className="text-[11px] text-[#A4AAB5] hover:text-[#F3EDE2] underline whitespace-nowrap shrink-0"
                          >
                            Download .SRT Captions
                          </button>
                        </div>
                        <ol className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                          {video.cues.map((cue, idx) => {
                            const playhead = playbackTimeByCut[video.cut] ?? 0;
                            const placement =
                              activeMixed?.syncPlan?.strategy === 'scene-locked'
                                ? activeMixed.syncPlan.placements[idx]
                                : undefined;
                            const effectiveStart = placement
                              ? placement.targetStartSec
                              : cue.startSec;
                            const effectiveEnd = placement
                              ? Math.max(cue.endSec, placement.targetEndSec)
                              : cue.endSec;
                            const isActive =
                              playhead >= effectiveStart - 0.05 &&
                              playhead <= effectiveEnd + 0.08;

                            return (
                              <li key={cue.id}>
                                <button
                                  type="button"
                                  data-testid={`script-cue-item-${video.cut}-${cue.id}`}
                                  onClick={() => handleSeekCue(video.cut, effectiveStart)}
                                  className={
                                    isActive
                                      ? 'w-full text-left p-2 rounded-lg bg-[#181B24] border border-[#E2B76E]/55 transition-colors space-y-1'
                                      : 'w-full text-left p-2 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/12 hover:border-[#E2B76E]/30 transition-colors space-y-1'
                                  }
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                                    <span className="inline-flex items-center gap-1.5 text-[#E2B76E] tabular-nums">
                                      <Play className="w-2.5 h-2.5" aria-hidden="true" />
                                      <span>
                                        {formatCueTimestamp(cue.startSec)} –{' '}
                                        {formatCueTimestamp(cue.endSec)}
                                      </span>
                                      <span className="text-[#A4AAB5]">· {cue.label}</span>
                                    </span>
                                    {placement && (
                                      <span
                                        data-testid={`cue-placement-${video.cut}-${cue.id}`}
                                        className="text-[#9FD6B8] tabular-nums"
                                      >
                                        Locked @ {formatCueTimestamp(placement.targetStartSec)} ·{' '}
                                        {placement.tempo.toFixed(2)}×
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-[#F3EDE2]/95 leading-snug">
                                    {cue.text}
                                  </p>
                                </button>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    )}
                  </div>

                  {/* Recommended YouTube Title & Playlist */}
                  <div className="pt-4 border-t border-[#E2B76E]/12 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#E2B76E]">
                        Recommended Video Title &amp; Playlist
                      </span>
                      <CopyButton
                        text={video.recommendedTitle}
                        ariaLabel={`Copy recommended title for ${video.shortLabel}`}
                      />
                    </div>
                    <p className="text-xs text-[#F3EDE2] leading-relaxed">
                      {video.recommendedTitle}
                    </p>
                    <p className="text-[11px] text-[#A4AAB5]">
                      Playlist: <strong className="text-[#E2B76E]">{video.recommendedPlaylist}</strong>
                    </p>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
