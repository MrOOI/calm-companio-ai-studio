import React, { useMemo, useState } from 'react';
import {
  ChannelConfig,
  GENERATED_IMAGES,
  RECOMMENDED_PLAYLISTS,
  SETUP_CHECKLIST,
  calculateTagCharCount,
} from '../utils/channelKit';
import {
  CHANNEL_POV_CHARTER,
  DAILY_32S_BLUEPRINT,
  HERO_LORE_SEEDS,
  HOOK_ARCHETYPES,
  HookArchetypeId,
  LoreHeroId,
  SHORTS_500_VIEW_DIAGNOSTICS,
  generateHeroHookPackage,
} from '../utils/viralGrowthKit';
import { CopyButton } from './CopyButton';

interface GrowthHooksPanelProps {
  config: ChannelConfig;
  checkedIds: string[];
  onUpdateConfig: (partial: Partial<ChannelConfig>) => void;
  onToggleCheck: (id: string) => void;
}

const HERO_THUMBNAIL_MAP: Record<LoreHeroId, string> = {
  slark: GENERATED_IMAGES.slarkPrison,
  pudge: GENERATED_IMAGES.pudgeBattlefield,
  'night-stalker': '/assets/calm-companion-night-stalker-poster.jpg',
  enchantress: GENERATED_IMAGES.aiushthaForest,
  'centaur-warrunner': '/assets/calm-companion-centaur-poster.jpg',
  slardar: '/assets/calm-companion-slardar-poster.jpg',
  bristleback: '/assets/calm-companion-sad-beginnings-bristleback-poster.jpg',
};

export const GrowthHooksPanel: React.FC<GrowthHooksPanelProps> = ({
  config,
  checkedIds,
  onUpdateConfig,
  onToggleCheck,
}) => {
  const [selectedHero, setSelectedHero] = useState<LoreHeroId>('slark');
  const [selectedArchetype, setSelectedArchetype] = useState<HookArchetypeId>('only-survivor');

  const hookPkg = useMemo(
    () => generateHeroHookPackage(selectedHero, selectedArchetype),
    [selectedHero, selectedArchetype]
  );

  const defaultTagsStr = config.defaultVideoTags.join(', ');
  const tagCharCount = calculateTagCharCount(config.defaultVideoTags);
  const completedCount = checkedIds.length;
  const totalCount = SETUP_CHECKLIST.length;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  return (
    <section aria-labelledby="growth-hooks-heading" className="space-y-10">
      {/* Page Header */}
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-mono tracking-wider text-[#A4AAB5]">
          SINGLE POV · DAILY 32S FORMAT · 500-VIEW SHELF BREAKOUT
        </p>
        <h1
          id="growth-hooks-heading"
          className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F3EDE2]"
        >
          Daily Shorts Format &amp; Viral Hook Lab
        </h1>
        <p className="text-sm sm:text-base text-[#A4AAB5] leading-relaxed">
          Everything needed to break past the 500-view ceiling: one strict dark-fantasy lore POV, a repeatable 32-second daily structure, and scroll-stopping 0–2.5s hooks built for Dota 2 viewers.
        </p>
      </div>

      {/* 01. Why Shorts Stall at 500 Views & Exact Fix */}
      <div className="p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-5">
        <div className="pb-4 border-b border-[#E2B76E]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#F3EDE2]">
              01. Why Your Shorts Freeze Around 500 Views (And How to Break Out)
            </h2>
            <p className="text-xs text-[#A4AAB5]">
              Stage-1 Shorts testing (300–600 impressions) only expands when Viewed Rate clears 72%+ and retention loops near 100%.
            </p>
          </div>
          <span className="text-xs font-mono text-[#E2B76E] tabular-nums whitespace-nowrap">
            Target: 74%+ Viewed · 102%+ APV
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {SHORTS_500_VIEW_DIAGNOSTICS.map((diag, idx) => (
            <div
              key={diag.id}
              data-testid={`diagnostic-card-${diag.id}`}
              className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[#E06C53]">BOTTLENECK 0{idx + 1}</span>
                  <span className="text-[#E2B76E] tabular-nums">{diag.metricTarget}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#F3EDE2]">{diag.problem}</h3>
                <p className="text-xs text-[#A4AAB5] leading-relaxed">{diag.why500Views}</p>
              </div>
              <div className="pt-3 border-t border-[#E2B76E]/10 space-y-1">
                <p className="text-[11px] font-mono text-[#E2B76E]">EXACT FIX</p>
                <p className="text-xs text-[#F3EDE2]/95 leading-relaxed">{diag.exactFix}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 02. Single POV Charter & Daily 32-Second Repeatable Blueprint */}
      <div className="p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E2B76E]/12">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#F3EDE2]">
              02. Single Point of View &amp; Daily 32-Second Format
            </h2>
            <p className="text-xs text-[#A4AAB5]">
              {CHANNEL_POV_CHARTER.singlePovStatement}
            </p>
          </div>
          <div className="text-xs font-mono text-[#E2B76E] tabular-nums whitespace-nowrap shrink-0">
            {CHANNEL_POV_CHARTER.uploadCadence}
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-mono text-[#E2B76E]">NON-NEGOTIABLE DAILY RULE</p>
            <p className="text-xs sm:text-sm text-[#F3EDE2] leading-relaxed">
              {CHANNEL_POV_CHARTER.goldenRule}
            </p>
          </div>
          <CopyButton
            text={`${CHANNEL_POV_CHARTER.dailyFormatName}\n${CHANNEL_POV_CHARTER.singlePovStatement}\nRule: ${CHANNEL_POV_CHARTER.goldenRule}`}
            label="Copy Format Spec"
            ariaLabel="Copy daily 32-second format rules"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {DAILY_32S_BLUEPRINT.map((beat, idx) => (
            <div
              key={beat.id}
              className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 space-y-2.5"
            >
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-[#E2B76E]">{beat.window}</span>
                <span className="text-[#A4AAB5]">{beat.durationSec}s</span>
              </div>
              <h3 className="text-sm font-semibold text-[#F3EDE2]">
                {idx + 1}. {beat.label}
              </h3>
              <p className="text-xs text-[#A4AAB5] leading-relaxed">{beat.purpose}</p>
              <div className="pt-2 border-t border-[#E2B76E]/10 space-y-1 text-[11px]">
                <p className="text-[#F3EDE2]/90">
                  <strong className="text-[#E2B76E]">Visual:</strong> {beat.visualRule}
                </p>
                <p className="text-[#A4AAB5]">
                  <strong className="text-[#F3EDE2]">Audio:</strong> {beat.audioRule}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 03. Interactive Scroll-Stopper Hook & Daily Episode Generator */}
      <div className="p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/25 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2B76E]/12">
          <div>
            <h2 className="text-lg font-semibold text-[#F3EDE2]">
              03. Scroll-Stopper Hook Generator (0:00 – 0:02.5)
            </h2>
            <p className="text-xs text-[#A4AAB5]">
              Pick today&apos;s hero and hook angle to generate your opening 2.5s visual frame, spoken hook, loop bridge, and title.
            </p>
          </div>
          <CopyButton
            text={`${hookPkg.shortTitle}\n\n[ON-SCREEN 0:00–0:02.5]: ${hookPkg.onScreenWords}\n\n${hookPkg.full32SecScript}\n\nPinned Comment: ${hookPkg.pinnedComment}`}
            label="Copy Full Episode Pack"
            ariaLabel="Copy complete generated daily Short episode package"
          />
        </div>

        {/* Hero & Hook Selectors */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#E2B76E]">
              1. Select Today&apos;s Hero
            </span>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(HERO_LORE_SEEDS) as LoreHeroId[]).map((heroId) => {
                const seed = HERO_LORE_SEEDS[heroId];
                const active = selectedHero === heroId;
                return (
                  <button
                    key={heroId}
                    type="button"
                    data-testid={`hook-hero-${heroId}`}
                    onClick={() => setSelectedHero(heroId)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#E2B76E] text-[#0A0B0E] border-[#E2B76E]'
                        : 'bg-[#0D0F14] text-[#A4AAB5] border-[#E2B76E]/20 hover:text-[#F3EDE2]'
                    }`}
                  >
                    {seed.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#E2B76E]">
              2. Select High-Retention Hook Angle
            </span>
            <div className="flex flex-wrap gap-2">
              {HOOK_ARCHETYPES.map((arch) => {
                const active = selectedArchetype === arch.id;
                return (
                  <button
                    key={arch.id}
                    type="button"
                    data-testid={`hook-archetype-${arch.id}`}
                    onClick={() => setSelectedArchetype(arch.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#E2B76E] text-[#0A0B0E] border-[#E2B76E]'
                        : 'bg-[#0D0F14] text-[#A4AAB5] border-[#E2B76E]/20 hover:text-[#F3EDE2]'
                    }`}
                  >
                    {arch.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live 9:16 Safe-Zone Hook Preview + Copyable Script Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 9:16 Hook Frame Safe-Zone Preview */}
          <div className="lg:col-span-4 flex flex-col items-center space-y-2">
            <div
              data-testid="hook-frame-preview"
              className="relative w-full max-w-[270px] aspect-[9/16] rounded-xl overflow-hidden border border-[#E2B76E]/35 bg-[#0A0B0E] shadow-xl"
            >
              <img
                src={HERO_THUMBNAIL_MAP[selectedHero]}
                alt={`${hookPkg.heroName} hook frame preview`}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/35 to-black/85" />

              {/* Safe-zone On-Screen 3-Word Hook */}
              <div className="absolute inset-x-4 top-1/3 -translate-y-1/2 text-center space-y-2">
                <p className="text-[10px] font-mono tracking-widest text-[#E2B76E]">
                  0:00 – 0:02.5 HOOK
                </p>
                <p
                  data-testid="hook-onscreen-words"
                  className="font-display text-xl font-bold tracking-wide text-[#F3EDE2] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
                >
                  {hookPkg.onScreenWords}
                </p>
              </div>

              {/* Lower-Third Danger Zone Warning */}
              <div className="absolute inset-x-0 bottom-0 h-24 border-t border-dashed border-[#E06C53]/60 bg-black/55 px-3 py-2 flex items-end justify-between text-[10px] font-mono text-[#A4AAB5]">
                <span>Keep captions above here</span>
                <span>Shorts UI zone</span>
              </div>
            </div>
            <p className="text-[11px] font-mono text-[#A4AAB5] text-center">
              Safe-Zone Visual: Upper-middle text avoids Shorts title/like buttons.
            </p>
          </div>

          {/* Copyable Package Details */}
          <div className="lg:col-span-8 space-y-4">
            <div className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-mono text-[#E2B76E]">
                  SPOKEN HOOK (0:00 – 0:02.5)
                </span>
                <CopyButton
                  text={hookPkg.spokenHook}
                  label="Copy Spoken Hook"
                  ariaLabel="Copy spoken 2.5 second hook"
                />
              </div>
              <p
                data-testid="hook-spoken-line"
                className="text-sm sm:text-base font-medium text-[#F3EDE2] leading-relaxed"
              >
                &ldquo;{hookPkg.spokenHook}&rdquo;
              </p>
              <p className="text-xs text-[#A4AAB5]">
                <strong className="text-[#F3EDE2]">Frame 1 Camera Direction:</strong>{' '}
                {hookPkg.visualHookShot}
              </p>
            </div>

            <div className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-mono text-[#E2B76E]">
                  FULL 32-SECOND LOOPED SCRIPT (WITH 0:25 REVEAL)
                </span>
                <CopyButton
                  text={hookPkg.full32SecScript}
                  label="Copy 32s Script"
                  ariaLabel="Copy full 32 second looped script"
                />
              </div>
              <pre className="text-xs font-sans text-[#F3EDE2]/95 whitespace-pre-wrap leading-relaxed">
                {hookPkg.full32SecScript}
              </pre>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#E2B76E]">SHORT TITLE (&lt; 60 CHARS)</span>
                  <CopyButton text={hookPkg.shortTitle} label="Copy Title" />
                </div>
                <p data-testid="hook-short-title" className="text-xs font-medium text-[#F3EDE2]">
                  {hookPkg.shortTitle}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#E2B76E]">PINNED COMMENT TRIGGER</span>
                  <CopyButton text={hookPkg.pinnedComment} label="Copy Comment" />
                </div>
                <p className="text-xs text-[#A4AAB5] leading-relaxed">
                  {hookPkg.pinnedComment}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 04. Upload Defaults */}
      <div className="p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-6">
        <div className="pb-4 border-b border-[#E2B76E]/12">
          <h2 className="text-lg font-semibold text-[#F3EDE2]">
            04. Settings → Upload Defaults (Dota 2 Shorts Preset)
          </h2>
          <p className="text-xs text-[#A4AAB5]">
            Lock every daily upload to Gaming + Dota 2 Lore defaults so YouTube routes your Shorts straight to MOBA players.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 space-y-2">
            <label htmlFor="upl-vis" className="block text-xs font-medium text-[#E2B76E]">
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
              className="w-full px-2.5 py-2 rounded bg-[#12141A] border border-[#E2B76E]/20 text-xs text-[#F3EDE2] focus:outline-none focus:border-[#E2B76E]"
            >
              <option value="Public">Public (Daily 16:30 UTC Schedule)</option>
              <option value="Unlisted">Unlisted (Pre-check loop timing)</option>
              <option value="Private">Private</option>
            </select>
            <p className="text-[11px] text-[#A4AAB5]">
              Schedule daily at 16:30 UTC to catch EU, CIS, SEA evening &amp; NA afternoon gaming feeds.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 space-y-2">
            <label htmlFor="upl-cat" className="block text-xs font-medium text-[#E2B76E]">
              Video Category (Crucial Signal)
            </label>
            <select
              id="upl-cat"
              value={config.uploadCategory}
              onChange={(e) => onUpdateConfig({ uploadCategory: e.target.value })}
              className="w-full px-2.5 py-2 rounded bg-[#12141A] border border-[#E2B76E]/20 text-xs text-[#F3EDE2] focus:outline-none focus:border-[#E2B76E]"
            >
              <option value="Gaming">Gaming — Dota 2 (Required)</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Film & Animation">Film &amp; Animation</option>
            </select>
            <p className="text-[11px] text-[#A4AAB5]">
              Always set Category = Gaming and Game Title = Dota 2 on every Short.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 space-y-2">
            <span className="block text-xs font-medium text-[#E2B76E]">
              Comment Velocity Rule
            </span>
            <p className="text-xs font-semibold text-[#F3EDE2]">
              Pin Hero Request Within 60s
            </p>
            <p className="text-[11px] text-[#A4AAB5] leading-snug">
              High-reply debates (&quot;Which hero next?&quot;) keep the video playing in the background while viewers type, pushing APV past 105%.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="upl-title-tpl" className="text-xs font-medium text-[#E2B76E]">
              Daily Title Formula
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
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 text-sm text-[#F3EDE2] focus:outline-none focus:border-[#E2B76E]"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="upl-desc" className="text-xs font-medium text-[#E2B76E]">
              Default Short Description Template
            </label>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#A4AAB5] tabular-nums">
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
            rows={7}
            value={config.defaultVideoDescription}
            onChange={(e) =>
              onUpdateConfig({ defaultVideoDescription: e.target.value })
            }
            className="w-full px-3.5 py-3 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 text-sm text-[#F3EDE2] leading-relaxed focus:outline-none focus:border-[#E2B76E]"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="upl-tags" className="text-xs font-medium text-[#E2B76E]">
              Default Video Tags (Comma-Separated)
            </label>
            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-mono tabular-nums ${
                  tagCharCount > 500 ? 'text-amber-300' : 'text-[#A4AAB5]'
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
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 text-xs font-mono text-[#F3EDE2] focus:outline-none focus:border-[#E2B76E]"
          />
        </div>
      </div>

      {/* 05. Curated Lore Playlists */}
      <div className="p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-5">
        <div className="pb-3 border-b border-[#E2B76E]/12">
          <h2 className="text-lg font-semibold text-[#F3EDE2]">
            05. Focused Lore Series Playlists
          </h2>
          <p className="text-xs text-[#A4AAB5]">
            Group all Shorts into these {RECOMMENDED_PLAYLISTS.length} canonical lore series so binge sessions chain automatically.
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
              `• Add new videos to top: ${pl.settings.addNewVideosToTop ? 'On' : 'Off'}`,
              `• Official series playlist: ${pl.settings.officialSeriesPlaylist ? 'On' : 'Off'}`,
              `• Allow embedding: ${pl.settings.allowEmbedding ? 'On' : 'Off'}`,
            ].join('\n');

            return (
              <div
                key={pl.id}
                data-testid={`playlist-card-${pl.id}`}
                className="p-4 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-mono text-[#A4AAB5]">
                      0{idx + 1} · {pl.focus}
                    </p>
                    <h3 className="text-sm font-semibold text-[#F3EDE2] mt-0.5">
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
                <p className="text-xs text-[#A4AAB5] whitespace-pre-line leading-relaxed">
                  {pl.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 06. Interactive Channel Pivot Checklist */}
      <div className="p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2B76E]/12">
          <div>
            <h2 className="text-lg font-semibold text-[#F3EDE2]">
              06. Channel Redesign Launch Checklist
            </h2>
            <p className="text-xs text-[#A4AAB5]">
              Complete these steps inside YouTube Studio to clear mixed audience signals before your next daily Short.
            </p>
          </div>
          <span
            data-testid="checklist-progress-label"
            className="text-xs font-mono text-[#E2B76E] tabular-nums"
          >
            {completedCount} / {totalCount} complete ({progressPct}%)
          </span>
        </div>

        <div className="w-full h-1.5 rounded-full bg-[#0D0F14] overflow-hidden">
          <div
            className="h-full bg-[#E2B76E] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <ul className="divide-y divide-[#E2B76E]/10">
          {SETUP_CHECKLIST.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <li key={item.id} className="py-3.5 first:pt-1 last:pb-1">
                <label className="flex items-start gap-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCheck(item.id)}
                    className="mt-1 w-4 h-4 rounded accent-[#E2B76E] shrink-0"
                  />
                  <div className="space-y-0.5 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span
                        className={`text-sm font-medium ${
                          checked ? 'line-through text-[#A4AAB5]' : 'text-[#F3EDE2]'
                        }`}
                      >
                        {item.step}
                      </span>
                      <span className="text-xs font-mono text-[#A4AAB5]">
                        · {item.section}
                      </span>
                    </div>
                    <p className="text-xs text-[#A4AAB5] leading-relaxed">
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
