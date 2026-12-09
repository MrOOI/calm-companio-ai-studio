import React, { useState } from 'react';
import { RotateCcw, Plus, X, Download } from 'lucide-react';
import {
  ChannelConfig,
  ValidationIssue,
  calculateTagCharCount,
  normalizeHandle,
} from '../utils/channelKit';
import { CopyButton } from './CopyButton';

interface StudioSettingsPanelProps {
  config: ChannelConfig;
  issues: ValidationIssue[];
  onUpdateConfig: (partial: Partial<ChannelConfig>) => void;
  onResetDefaults: () => void;
  onExportGuide: () => void;
}

export const StudioSettingsPanel: React.FC<StudioSettingsPanelProps> = ({
  config,
  issues,
  onUpdateConfig,
  onResetDefaults,
  onExportGuide,
}) => {
  const [newKeyword, setNewKeyword] = useState('');

  const aboutCount = config.aboutDescription.length;
  const keywordCount = calculateTagCharCount(config.channelKeywords);
  const keywordsString = config.channelKeywords.join(', ');

  const getFieldIssue = (field: keyof ChannelConfig) =>
    issues.find((i) => i.field === field)?.message;

  const handleAddKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newKeyword.trim().toLowerCase();
    if (!cleaned) return;
    if (!config.channelKeywords.includes(cleaned)) {
      onUpdateConfig({ channelKeywords: [...config.channelKeywords, cleaned] });
    }
    setNewKeyword('');
  };

  const handleRemoveKeyword = (kw: string) => {
    onUpdateConfig({
      channelKeywords: config.channelKeywords.filter((item) => item !== kw),
    });
  };

  const handleLinkChange = (index: number, field: 'title' | 'url', value: string) => {
    const nextLinks = config.links.map((l, idx) =>
      idx === index ? { ...l, [field]: value } : l
    );
    onUpdateConfig({ links: nextLinks });
  };

  return (
    <section aria-labelledby="studio-settings-heading" className="space-y-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono tracking-wider text-[#B3C0B8]">
            YOUTUBE STUDIO CONFIGURATION
          </p>
          <h1
            id="studio-settings-heading"
            className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F2ECE1]"
          >
            Complete Channel Settings
          </h1>
          <p className="text-sm sm:text-base text-[#B3C0B8] leading-relaxed">
            Every setting below maps directly to YouTube Studio&apos;s screens. Customize any field to sync your live Channel View preview, then copy directly into YouTube Studio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#11251F] text-[#B3C0B8] border border-[#E6D5B8]/20 hover:text-[#F2ECE1] hover:border-[#E6D5B8]/40 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={onExportGuide}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E6D5B8] text-[#0B1A16] hover:bg-[#F2ECE1] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Full Settings (.txt)</span>
          </button>
        </div>
      </div>

      {/* 1. Customization -> Basic Info */}
      <div className="p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E6D5B8]/10">
          <div>
            <h2 className="text-lg font-semibold text-[#F2ECE1]">
              01. Customization → Basic info
            </h2>
            <p className="text-xs text-[#B3C0B8]">
              Public identity, handle, About tab copy, and external sanctuary links.
            </p>
          </div>
          <span className="text-xs font-mono text-[#B3C0B8]">YouTube Studio Path</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Channel Name */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="cfg-name" className="text-xs font-medium text-[#E6D5B8]">
                Channel Name
              </label>
              <CopyButton text={config.channelName} ariaLabel="Copy channel name" />
            </div>
            <input
              id="cfg-name"
              type="text"
              value={config.channelName}
              onChange={(e) => onUpdateConfig({ channelName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            />
            {getFieldIssue('channelName') && (
              <p className="text-xs text-amber-300" role="alert">
                Warning: {getFieldIssue('channelName')}
              </p>
            )}
          </div>

          {/* Handle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="cfg-handle" className="text-xs font-medium text-[#E6D5B8]">
                YouTube Handle
              </label>
              <CopyButton text={config.handle} ariaLabel="Copy channel handle" />
            </div>
            <input
              id="cfg-handle"
              type="text"
              value={config.handle}
              onChange={(e) => onUpdateConfig({ handle: e.target.value })}
              onBlur={(e) =>
                onUpdateConfig({ handle: normalizeHandle(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm font-mono text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            />
            {getFieldIssue('handle') && (
              <p className="text-xs text-amber-300" role="alert">
                Warning: {getFieldIssue('handle')}
              </p>
            )}
          </div>
        </div>

        {/* Channel Description */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="cfg-about" className="text-xs font-medium text-[#E6D5B8]">
              Channel Description (About Tab)
            </label>
            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-mono tabular-nums ${
                  aboutCount > 1000 ? 'text-amber-300' : 'text-[#B3C0B8]'
                }`}
              >
                {aboutCount} / 1000 chars
              </span>
              <CopyButton
                text={config.aboutDescription}
                label="Copy Description"
                ariaLabel="Copy channel description"
              />
            </div>
          </div>
          <textarea
            id="cfg-about"
            rows={10}
            value={config.aboutDescription}
            onChange={(e) => onUpdateConfig({ aboutDescription: e.target.value })}
            className="w-full px-3.5 py-3 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] leading-relaxed focus:outline-none focus:border-[#E6D5B8]"
          />
          {getFieldIssue('aboutDescription') && (
            <p className="text-xs text-amber-300" role="alert">
              Warning: {getFieldIssue('aboutDescription')}
            </p>
          )}
        </div>

        {/* Contact Email & Country */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="cfg-email" className="text-xs font-medium text-[#E6D5B8]">
                Contact Info Email
              </label>
              <CopyButton text={config.contactEmail} ariaLabel="Copy contact email" />
            </div>
            <input
              id="cfg-email"
              type="email"
              value={config.contactEmail}
              onChange={(e) => onUpdateConfig({ contactEmail: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="cfg-country" className="text-xs font-medium text-[#E6D5B8] block">
              Country of Residence (Settings → Channel)
            </label>
            <input
              id="cfg-country"
              type="text"
              value={config.country}
              onChange={(e) => onUpdateConfig({ country: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            />
          </div>
        </div>

        {/* Links */}
        <div className="space-y-3 pt-2">
          <span className="block text-xs font-medium text-[#E6D5B8]">
            Channel Links (Shown on About &amp; Header)
          </span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {config.links.map((link, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 space-y-2.5"
              >
                <div>
                  <label
                    htmlFor={`link-title-${idx}`}
                    className="block text-[11px] text-[#B3C0B8] mb-1"
                  >
                    Link {idx + 1} Title
                  </label>
                  <input
                    id={`link-title-${idx}`}
                    type="text"
                    value={link.title}
                    onChange={(e) => handleLinkChange(idx, 'title', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-[#11251F] border border-[#E6D5B8]/15 text-xs text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`link-url-${idx}`}
                    className="block text-[11px] text-[#B3C0B8] mb-1"
                  >
                    URL
                  </label>
                  <input
                    id={`link-url-${idx}`}
                    type="url"
                    value={link.url}
                    onChange={(e) => handleLinkChange(idx, 'url', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-[#11251F] border border-[#E6D5B8]/15 text-xs font-mono text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Settings -> Channel -> Basic & Advanced */}
      <div className="p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E6D5B8]/10">
          <div>
            <h2 className="text-lg font-semibold text-[#F2ECE1]">
              02. Settings → Channel (Keywords &amp; Audience)
            </h2>
            <p className="text-xs text-[#B3C0B8]">
              Search discovery keywords, COPPA audience flag, and community safety settings.
            </p>
          </div>
        </div>

        {/* Channel Keywords */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="new-kw-input" className="text-xs font-medium text-[#E6D5B8]">
              Channel Keywords (Paste comma-separated list into YouTube Studio)
            </label>
            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-mono tabular-nums ${
                  keywordCount > 500 ? 'text-amber-300' : 'text-[#B3C0B8]'
                }`}
              >
                {keywordCount} / 500 chars
              </span>
              <CopyButton
                text={keywordsString}
                label="Copy Keywords"
                ariaLabel="Copy all channel keywords"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 p-3.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15">
            {config.channelKeywords.map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#162F28] border border-[#E6D5B8]/20 text-xs text-[#F2ECE1]"
              >
                <span>{kw}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveKeyword(kw)}
                  aria-label={`Remove keyword ${kw}`}
                  className="text-[#B3C0B8] hover:text-[#F2ECE1]"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          <form onSubmit={handleAddKeyword} className="flex items-center gap-2 max-w-md">
            <input
              id="new-kw-input"
              type="text"
              placeholder="Add channel keyword (e.g. calming fireplace)"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-xs text-[#F2ECE1] placeholder:text-[#B3C0B8]/60 focus:outline-none focus:border-[#E6D5B8]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#162F28] text-[#E6D5B8] border border-[#E6D5B8]/25 hover:bg-[#1C3B32] whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>
        </div>

        {/* Advanced Settings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="p-4 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 space-y-2">
            <label htmlFor="cfg-kids" className="block text-xs font-medium text-[#E6D5B8]">
              Made for Kids
            </label>
            <select
              id="cfg-kids"
              value={config.madeForKids}
              onChange={(e) =>
                onUpdateConfig({ madeForKids: e.target.value as 'no' | 'yes' })
              }
              className="w-full px-2.5 py-2 rounded bg-[#11251F] border border-[#E6D5B8]/20 text-xs text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            >
              <option value="no">No, not made for kids (Recommended)</option>
              <option value="yes">Yes, made for kids</option>
            </select>
            <p className="text-[11px] text-[#B3C0B8] leading-snug">
              Keep &quot;No&quot; so comments, notifications, and Save-to-Playlist work for adult sleep listeners.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 space-y-2">
            <label htmlFor="cfg-comments" className="block text-xs font-medium text-[#E6D5B8]">
              Comment Moderation
            </label>
            <select
              id="cfg-comments"
              value={config.commentModeration}
              onChange={(e) =>
                onUpdateConfig({
                  commentModeration: e.target.value as ChannelConfig['commentModeration'],
                })
              }
              className="w-full px-2.5 py-2 rounded bg-[#11251F] border border-[#E6D5B8]/20 text-xs text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            >
              <option value="hold_inappropriate">Hold potentially inappropriate (Strict)</option>
              <option value="hold_all">Hold all comments for review</option>
              <option value="allow_all">Allow all comments</option>
            </select>
            <p className="text-[11px] text-[#B3C0B8] leading-snug">
              Protects the peaceful comment section from spam links and harsh replies.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 space-y-2">
            <label htmlFor="cfg-watermark" className="block text-xs font-medium text-[#E6D5B8]">
              Watermark Timing
            </label>
            <select
              id="cfg-watermark"
              value={config.watermarkTiming}
              onChange={(e) =>
                onUpdateConfig({
                  watermarkTiming: e.target.value as ChannelConfig['watermarkTiming'],
                })
              }
              className="w-full px-2.5 py-2 rounded bg-[#11251F] border border-[#E6D5B8]/20 text-xs text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            >
              <option value="entire_video">Entire video (Recommended)</option>
              <option value="custom_start">Custom start time (0:15)</option>
              <option value="end_of_video">End of video</option>
            </select>
            <p className="text-[11px] text-[#B3C0B8] leading-snug">
              Gentle corner brand mark throughout long sleep &amp; study sessions.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 space-y-3">
            <span className="block text-xs font-medium text-[#E6D5B8]">
              Captions &amp; Clips
            </span>
            <label className="flex items-center gap-2 text-xs text-[#F2ECE1] cursor-pointer">
              <input
                type="checkbox"
                checked={config.automaticCaptions}
                onChange={(e) =>
                  onUpdateConfig({ automaticCaptions: e.target.checked })
                }
                className="rounded accent-[#E6D5B8]"
              />
              <span>Automatic captions</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-[#F2ECE1] cursor-pointer">
              <input
                type="checkbox"
                checked={config.allowClips}
                onChange={(e) => onUpdateConfig({ allowClips: e.target.checked })}
                className="rounded accent-[#E6D5B8]"
              />
              <span>Allow viewer clips</span>
            </label>
          </div>
        </div>
      </div>

      {/* 3. Customization -> Layout */}
      <div className="p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-5">
        <div className="pb-3 border-b border-[#E6D5B8]/10">
          <h2 className="text-lg font-semibold text-[#F2ECE1]">
            03. Customization → Layout (Channel Home Architecture)
          </h2>
          <p className="text-xs text-[#B3C0B8]">
            Recommended video spotlights and shelf order for visitors landing on your Home tab.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="cfg-trailer" className="text-xs font-medium text-[#E6D5B8]">
                Channel Trailer (For Non-Subscribers)
              </label>
              <CopyButton text={config.trailerTitle} ariaLabel="Copy trailer title" />
            </div>
            <input
              id="cfg-trailer"
              type="text"
              value={config.trailerTitle}
              onChange={(e) => onUpdateConfig({ trailerTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="cfg-returning" className="text-xs font-medium text-[#E6D5B8]">
                Featured Video (For Returning Subscribers)
              </label>
              <CopyButton text={config.returningVideoTitle} ariaLabel="Copy featured video title" />
            </div>
            <input
              id="cfg-returning"
              type="text"
              value={config.returningVideoTitle}
              onChange={(e) =>
                onUpdateConfig({ returningVideoTitle: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#E6D5B8]">
            Recommended Home Tab Shelf Order
          </span>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {config.homeSections.map((sec, idx) => (
              <li
                key={idx}
                className="p-3 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 text-xs text-[#F2ECE1] space-y-1"
              >
                <span className="block font-mono text-[11px] text-[#B3C0B8] tabular-nums">
                  Shelf 0{idx + 1}
                </span>
                <span className="block font-medium">{sec}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};
