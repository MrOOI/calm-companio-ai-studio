import React from 'react';
import {
  ChannelConfig,
  RECOMMENDED_PLAYLISTS,
  SETUP_CHECKLIST,
  calculateTagCharCount,
} from '../utils/channelKit';
import { CopyButton } from './CopyButton';

interface UploadSeoChecklistPanelProps {
  config: ChannelConfig;
  checkedIds: string[];
  onUpdateConfig: (partial: Partial<ChannelConfig>) => void;
  onToggleCheck: (id: string) => void;
}

export const UploadSeoChecklistPanel: React.FC<UploadSeoChecklistPanelProps> = ({
  config,
  checkedIds,
  onUpdateConfig,
  onToggleCheck,
}) => {
  const defaultTagsStr = config.defaultVideoTags.join(', ');
  const tagCharCount = calculateTagCharCount(config.defaultVideoTags);
  const completedCount = checkedIds.length;
  const totalCount = SETUP_CHECKLIST.length;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  return (
    <section aria-labelledby="seo-kit-heading" className="space-y-10">
      {/* Header */}
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-mono tracking-wider text-[#B3C0B8]">
          UPLOAD DEFAULTS · PLAYLISTS · LAUNCH CHECKLIST
        </p>
        <h1
          id="seo-kit-heading"
          className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F2ECE1]"
        >
          Upload Defaults &amp; Inner Peace SEO Kit
        </h1>
        <p className="text-sm sm:text-base text-[#B3C0B8] leading-relaxed">
          Save time on every upload by pasting these defaults into YouTube Studio → Settings → Upload defaults, then follow the launch checklist below.
        </p>
      </div>

      {/* 1. Upload Defaults */}
      <div className="p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-6">
        <div className="pb-4 border-b border-[#E6D5B8]/10">
          <h2 className="text-lg font-semibold text-[#F2ECE1]">
            01. Settings → Upload defaults
          </h2>
          <p className="text-xs text-[#B3C0B8]">
            Pre-fills every video you upload with Calm Companion&apos;s sleep-safe promise, chapters, and tags.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 space-y-2">
            <label htmlFor="upl-vis" className="block text-xs font-medium text-[#E6D5B8]">
              Default Visibility
            </label>
            <select
              id="upl-vis"
              value={config.uploadVisibility}
              onChange={(e) =>
                onUpdateConfig({
                  uploadVisibility: e.target.value as ChannelConfig['uploadVisibility'],
                })
              }
              className="w-full px-2.5 py-2 rounded bg-[#11251F] border border-[#E6D5B8]/20 text-xs text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            >
              <option value="Unlisted">Unlisted (Recommended for checks)</option>
              <option value="Private">Private</option>
              <option value="Public">Public</option>
            </select>
            <p className="text-[11px] text-[#B3C0B8]">
              Upload Unlisted first so you can disable mid-roll ads before going Public.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 space-y-2">
            <label htmlFor="upl-cat" className="block text-xs font-medium text-[#E6D5B8]">
              Video Category
            </label>
            <select
              id="upl-cat"
              value={config.uploadCategory}
              onChange={(e) => onUpdateConfig({ uploadCategory: e.target.value })}
              className="w-full px-2.5 py-2 rounded bg-[#11251F] border border-[#E6D5B8]/20 text-xs text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
            >
              <option value="People & Blogs">People &amp; Blogs (Guided / Mindfulness)</option>
              <option value="Music">Music (Pure Ambient Soundscapes)</option>
              <option value="Entertainment">Entertainment (Visual Cabin Loops)</option>
            </select>
            <p className="text-[11px] text-[#B3C0B8]">
              Use People &amp; Blogs for spoken peace videos, or Music for instrumental sleep tracks.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 space-y-2">
            <span className="block text-xs font-medium text-[#E6D5B8]">
              Monetization Rule for Sleep
            </span>
            <p className="text-xs font-semibold text-[#F2ECE1]">
              Zero Mid-Roll Ads
            </p>
            <p className="text-[11px] text-[#B3C0B8] leading-snug">
              When monetized, keep only pre-roll ads enabled so loud ads never wake sleeping listeners—this builds massive channel loyalty.
            </p>
          </div>
        </div>

        {/* Title Formula */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="upl-title-tpl" className="text-xs font-medium text-[#E6D5B8]">
              Default Video Title Formula
            </label>
            <CopyButton
              text={config.defaultVideoTitleTemplate}
              label="Copy Formula"
              ariaLabel="Copy video title formula"
            />
          </div>
          <input
            id="upl-title-tpl"
            type="text"
            value={config.defaultVideoTitleTemplate}
            onChange={(e) =>
              onUpdateConfig({ defaultVideoTitleTemplate: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
          />
        </div>

        {/* Default Description */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="upl-desc" className="text-xs font-medium text-[#E6D5B8]">
              Default Video Description Template
            </label>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#B3C0B8] tabular-nums">
                {config.defaultVideoDescription.length} / 5000 chars
              </span>
              <CopyButton
                text={config.defaultVideoDescription}
                label="Copy Template"
                ariaLabel="Copy default video description template"
              />
            </div>
          </div>
          <textarea
            id="upl-desc"
            rows={11}
            value={config.defaultVideoDescription}
            onChange={(e) =>
              onUpdateConfig({ defaultVideoDescription: e.target.value })
            }
            className="w-full px-3.5 py-3 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] leading-relaxed focus:outline-none focus:border-[#E6D5B8]"
          />
        </div>

        {/* Default Tags */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="upl-tags" className="text-xs font-medium text-[#E6D5B8]">
              Default Video Tags (Comma-Separated)
            </label>
            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-mono tabular-nums ${
                  tagCharCount > 500 ? 'text-amber-300' : 'text-[#B3C0B8]'
                }`}
              >
                {tagCharCount} / 500 chars
              </span>
              <CopyButton
                text={defaultTagsStr}
                label="Copy Tags"
                ariaLabel="Copy default video tags"
              />
            </div>
          </div>
          <input
            id="upl-tags"
            type="text"
            value={defaultTagsStr}
            onChange={(e) =>
              onUpdateConfig({
                defaultVideoTags: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-xs font-mono text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
          />
        </div>
      </div>

      {/* 2. Curated Playlist Architecture & Settings */}
      <div className="p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-5">
        <div className="pb-3 border-b border-[#E6D5B8]/10">
          <h2 className="text-lg font-semibold text-[#F2ECE1]">
            02. Curated Playlist Architecture &amp; YouTube Settings
          </h2>
          <p className="text-xs text-[#B3C0B8]">
            Create these {RECOMMENDED_PLAYLISTS.length} playlists in YouTube Studio → Playlists. Use &quot;Dota 2 Heroes: Sad Beginnings &amp; Hidden Origins&quot; for your 2–3 min Shorts origin stories, &quot;Peaceful Christmas Memories &amp; Holiday Calm&quot; for holiday calm, and &quot;Cozy Rainy Cabins &amp; Fireplace Ambience&quot; for cabin rain sessions.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {RECOMMENDED_PLAYLISTS.map((pl, idx) => {
            const fullSetupText = [
              `Playlist Name: ${pl.title}`,
              ``,
              `Description:`,
              pl.description,
              ``,
              `YouTube Playlist Settings:`,
              `• Visibility: ${pl.settings.visibility}`,
              `• Ordering: ${pl.settings.ordering}`,
              `• Add new videos to top of playlist: ${pl.settings.addNewVideosToTop ? 'On' : 'Off'}`,
              `• Set as official series for this playlist: ${pl.settings.officialSeriesPlaylist ? 'On' : 'Off'}`,
              `• Allow embedding: ${pl.settings.allowEmbedding ? 'On' : 'Off'}`,
              `• Collaborators: ${pl.settings.allowCollaborators ? 'On' : 'Off'}`,
              `• Mid-roll ads on videos in playlist: ${pl.settings.midRollAds}`,
            ].join('\n');

            const isFeaturedPlaylist =
              pl.id === 'cozy-rainy-cabins-fireplace' ||
              pl.id === 'peaceful-christmas-memories' ||
              pl.id === 'dota2-heroes-sad-beginnings' ||
              pl.id === 'dota2-forgotten-legends';

            return (
              <div
                key={pl.id}
                data-testid={`playlist-card-${pl.id}`}
                className={`p-4 rounded-lg bg-[#0B1A16] border space-y-3 ${
                  isFeaturedPlaylist
                    ? 'border-[#E6D5B8]/45'
                    : 'border-[#E6D5B8]/15'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-mono text-[#B3C0B8]">
                      0{idx + 1} · {pl.focus}
                    </p>
                    <h3 className="text-sm font-semibold text-[#F2ECE1] mt-0.5">
                      {pl.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <CopyButton
                      text={`${pl.title}\n\n${pl.description}`}
                      label="Copy Name & Desc"
                      ariaLabel={`Copy playlist ${pl.title}`}
                    />
                    <CopyButton
                      text={fullSetupText}
                      label="Copy Settings"
                      ariaLabel={`Copy settings for playlist ${pl.title}`}
                    />
                  </div>
                </div>
                <p className="text-xs text-[#B3C0B8] whitespace-pre-line leading-relaxed">
                  {pl.description}
                </p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-3 border-t border-[#E6D5B8]/10 text-[11px]">
                  <div>
                    <dt className="text-[#B3C0B8]">Visibility</dt>
                    <dd className="text-[#F2ECE1] font-medium">{pl.settings.visibility}</dd>
                  </div>
                  <div>
                    <dt className="text-[#B3C0B8]">Official Series</dt>
                    <dd className="text-[#F2ECE1] font-medium">
                      {pl.settings.officialSeriesPlaylist ? 'On (Recommended)' : 'Off'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#B3C0B8]">Ordering</dt>
                    <dd className="text-[#F2ECE1] font-medium">{pl.settings.ordering}</dd>
                  </div>
                  <div>
                    <dt className="text-[#B3C0B8]">Embedding / Mid-Rolls</dt>
                    <dd className="text-[#F2ECE1] font-medium">
                      {pl.settings.allowEmbedding ? 'Embed On' : 'Embed Off'} ·{' '}
                      {pl.settings.midRollAds}
                    </dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Interactive Launch Checklist */}
      <div className="p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E6D5B8]/10">
          <div>
            <h2 className="text-lg font-semibold text-[#F2ECE1]">
              03. Channel Launch Checklist
            </h2>
            <p className="text-xs text-[#B3C0B8]">
              Track your setup progress inside YouTube Studio. Saved automatically in your browser.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              data-testid="checklist-progress-label"
              className="text-xs font-mono text-[#E6D5B8] tabular-nums"
            >
              {completedCount} / {totalCount} complete ({progressPct}%)
            </span>
          </div>
        </div>

        <div className="w-full h-1.5 rounded-full bg-[#0B1A16] overflow-hidden">
          <div
            className="h-full bg-[#E6D5B8] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <ul className="divide-y divide-[#E6D5B8]/10">
          {SETUP_CHECKLIST.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <li key={item.id} className="py-3.5 first:pt-1 last:pb-1">
                <label className="flex items-start gap-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCheck(item.id)}
                    className="mt-1 w-4 h-4 rounded accent-[#E6D5B8] shrink-0"
                  />
                  <div className="space-y-0.5 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span
                        className={`text-sm font-medium ${
                          checked ? 'line-through text-[#B3C0B8]' : 'text-[#F2ECE1]'
                        }`}
                      >
                        {item.step}
                      </span>
                      <span className="text-xs font-mono text-[#B3C0B8]">
                        · {item.section}
                      </span>
                    </div>
                    <p className="text-xs text-[#B3C0B8] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
