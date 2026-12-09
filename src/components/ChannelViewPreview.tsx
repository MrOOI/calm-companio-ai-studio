import React, { useState } from 'react';
import { Monitor, Smartphone, Play, Bell, Check, ExternalLink } from 'lucide-react';
import {
  ChannelConfig,
  GENERATED_IMAGES,
  RECOMMENDED_PLAYLISTS,
  SAMPLE_VIDEOS,
} from '../utils/channelKit';
import { BrandMark } from './BrandMark';

interface ChannelViewPreviewProps {
  config: ChannelConfig;
  onNavigateTab: (tab: 'videos' | 'files' | 'settings' | 'seo') => void;
}

type DeviceFrame = 'desktop' | 'mobile';
type YouTubeTheme = 'dark' | 'light';
type YouTubeChannelTab = 'home' | 'videos' | 'playlists' | 'about';

export const ChannelViewPreview: React.FC<ChannelViewPreviewProps> = ({
  config,
  onNavigateTab,
}) => {
  const [device, setDevice] = useState<DeviceFrame>('desktop');
  const [ytTheme, setYtTheme] = useState<YouTubeTheme>('dark');
  const [ytTab, setYtTab] = useState<YouTubeChannelTab>('home');
  const [subscribed, setSubscribed] = useState(false);
  const [showSafeGuide, setShowSafeGuide] = useState(false);

  const isDark = ytTheme === 'dark';
  const ytBg = isDark ? 'bg-[#0F0F0F] text-[#F1F1F1]' : 'bg-[#FFFFFF] text-[#0F0F0F]';
  const ytMuted = isDark ? 'text-[#AAAAAA]' : 'text-[#606060]';
  const ytBorder = isDark ? 'border-white/10' : 'border-black/10';
  const ytSurface = isDark ? 'bg-[#1A1A1A]' : 'bg-[#F2F2F2]';

  const shortAbout =
    config.aboutDescription.split('\n')[0] || config.tagline;

  return (
    <section aria-labelledby="preview-heading" className="space-y-8">
      {/* Section Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono tracking-wider text-[#B3C0B8]">
            YOUTUBE CHANNEL PREVIEW
          </p>
          <h1
            id="preview-heading"
            className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F2ECE1]"
          >
            {config.channelName} on YouTube
          </h1>
          <p className="text-sm sm:text-base text-[#B3C0B8] leading-relaxed">
            Preview how your Deep Forest Green and Warm Beige brand appears to visitors across desktop and mobile before uploading assets to YouTube Studio.
          </p>
        </div>

        {/* Interactive Preview Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Preview viewport size"
            className="inline-flex items-center p-1 rounded-lg bg-[#11251F] border border-[#E6D5B8]/15"
          >
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                device === 'desktop'
                  ? 'bg-[#E6D5B8] text-[#0B1A16]'
                  : 'text-[#B3C0B8] hover:text-[#F2ECE1]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                device === 'mobile'
                  ? 'bg-[#E6D5B8] text-[#0B1A16]'
                  : 'text-[#B3C0B8] hover:text-[#F2ECE1]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mobile</span>
            </button>
          </div>

          <div
            role="group"
            aria-label="YouTube appearance theme"
            className="inline-flex items-center p-1 rounded-lg bg-[#11251F] border border-[#E6D5B8]/15"
          >
            <button
              type="button"
              onClick={() => setYtTheme('dark')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                ytTheme === 'dark'
                  ? 'bg-[#E6D5B8] text-[#0B1A16]'
                  : 'text-[#B3C0B8] hover:text-[#F2ECE1]'
              }`}
            >
              YouTube Dark
            </button>
            <button
              type="button"
              onClick={() => setYtTheme('light')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                ytTheme === 'light'
                  ? 'bg-[#E6D5B8] text-[#0B1A16]'
                  : 'text-[#B3C0B8] hover:text-[#F2ECE1]'
              }`}
            >
              YouTube Light
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowSafeGuide((v) => !v)}
            aria-pressed={showSafeGuide}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showSafeGuide
                ? 'bg-[#E6D5B8] text-[#0B1A16] border-[#E6D5B8]'
                : 'bg-[#11251F] text-[#E6D5B8] border-[#E6D5B8]/25 hover:border-[#E6D5B8]/50'
            }`}
          >
            {showSafeGuide ? 'Hide Safe Zone' : 'Show Safe Zone'}
          </button>
        </div>
      </div>

      {/* Simulated YouTube Browser / Mobile Frame */}
      <div className="flex justify-center">
        <div
          data-testid="youtube-preview-frame"
          className={`w-full transition-all duration-200 rounded-xl border border-[#E6D5B8]/20 overflow-hidden shadow-2xl ${ytBg} ${
            device === 'mobile' ? 'max-w-[400px]' : 'max-w-full'
          }`}
        >
          {/* Simulated YouTube App Top Bar */}
          <div
            className={`flex items-center justify-between px-4 sm:px-6 py-3 border-b ${ytBorder}`}
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-4 rounded bg-[#FF0000] flex items-center justify-center">
                <Play className="w-2.5 h-2.5 text-white fill-white" aria-hidden="true" />
              </div>
              <span className="text-sm font-semibold tracking-tight">YouTube</span>
            </div>
            <div
              className={`hidden sm:flex items-center px-4 py-1.5 rounded-full text-xs border ${ytBorder} ${ytSurface} ${ytMuted} w-72`}
            >
              Search Calm Companion
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs ${ytMuted}`}>{config.handle}</span>
            </div>
          </div>

          {/* Channel Banner Area (2560x423 Desktop / 1546x423 Mobile) */}
          <div className="px-0 sm:px-6 pt-0 sm:pt-4">
            <div
              className={`relative w-full overflow-hidden ${
                device === 'mobile' ? 'h-28' : 'h-44 sm:h-52 sm:rounded-xl'
              } bg-[#0D211C]`}
            >
              <img
                src={GENERATED_IMAGES.bannerScene}
                alt="Calm Companion snowy forest cabin under starry sky channel banner"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0B1A16]/65 via-[#0B1A16]/45 to-[#0B1A16]/75" />

              {/* Banner Center Lockup inside 1546x423 Safe Area */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <BrandMark
                  className={device === 'mobile' ? 'w-5 h-5 mb-1' : 'w-8 h-8 mb-1.5'}
                  color="#E6D5B8"
                />
                <div
                  className={`font-sans font-semibold tracking-[0.18em] text-[#F4EFE6] ${
                    device === 'mobile' ? 'text-sm' : 'text-xl sm:text-2xl'
                  }`}
                >
                  {config.channelName.toUpperCase()}
                </div>
                <div
                  className={`font-display text-[#E6D5B8] ${
                    device === 'mobile' ? 'text-[11px] mt-0.5' : 'text-xs sm:text-sm mt-1'
                  }`}
                >
                  {config.tagline}
                </div>
                <div
                  className={`font-sans tracking-[0.2em] text-[#F2ECE1]/80 ${
                    device === 'mobile' ? 'text-[8px] mt-1' : 'text-[10px] mt-2'
                  }`}
                >
                  {config.pillars}
                </div>
              </div>

              {/* Optional Safe Zone Inspector Overlay */}
              {showSafeGuide && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div
                    className="h-full border-2 border-dashed border-[#E6D5B8] bg-[#E6D5B8]/10 flex items-start justify-between p-2"
                    style={{ width: device === 'mobile' ? '92%' : '60.4%' }}
                  >
                    <span className="text-[10px] font-mono bg-[#0B1A16]/90 text-[#E6D5B8] px-1.5 py-0.5 rounded">
                      Safe Zone 1546×423
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Channel Identity Header */}
          <div className="px-4 sm:px-8 pt-5 pb-4">
            <div
              className={`flex ${
                device === 'mobile' ? 'flex-col items-center text-center' : 'flex-col sm:flex-row sm:items-center'
              } gap-5`}
            >
              {/* 800x800 Avatar Circular Preview */}
              <div
                className={`rounded-full bg-gradient-to-b from-[#15342B] to-[#081512] border border-[#E6D5B8]/35 flex flex-col items-center justify-center shrink-0 shadow-md ${
                  device === 'mobile' ? 'w-20 h-20' : 'w-28 h-28 sm:w-32 sm:h-32'
                }`}
              >
                <BrandMark
                  className={device === 'mobile' ? 'w-9 h-9' : 'w-14 h-14'}
                  color="#E6D5B8"
                />
              </div>

              {/* Channel Metadata & Subscribe Action */}
              <div className="flex-1 min-w-0 space-y-2">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  {config.channelName}
                </h2>
                <div
                  className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm ${ytMuted} ${
                    device === 'mobile' ? 'justify-center' : ''
                  }`}
                >
                  <span className="font-medium">{config.handle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">12.4K subscribers</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{SAMPLE_VIDEOS.length} videos</span>
                </div>
                <p className={`text-xs sm:text-sm ${ytMuted} line-clamp-2 max-w-2xl`}>
                  {shortAbout}
                </p>
                <div
                  className={`flex flex-wrap items-center gap-3 pt-1 ${
                    device === 'mobile' ? 'justify-center' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSubscribed((s) => !s)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      subscribed
                        ? `${ytSurface} border ${ytBorder}`
                        : isDark
                        ? 'bg-[#F1F1F1] text-[#0F0F0F] hover:bg-white'
                        : 'bg-[#0F0F0F] text-white hover:bg-black/85'
                    }`}
                  >
                    {subscribed ? (
                      <>
                        <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Subscribed</span>
                      </>
                    ) : (
                      <span>Subscribe</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('files')}
                    className={`px-3.5 py-2 rounded-full text-xs font-medium border ${ytBorder} ${ytSurface} hover:opacity-90 transition-opacity whitespace-nowrap shrink-0`}
                  >
                    Download Brand Files
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* YouTube Navigation Tabs */}
          <div className={`px-4 sm:px-8 border-b ${ytBorder} flex items-center gap-6 overflow-x-auto`}>
            {(['home', 'videos', 'playlists', 'about'] as YouTubeChannelTab[]).map((tab) => {
              const active = ytTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setYtTab(tab)}
                  className={`py-3 text-sm font-medium capitalize border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? isDark
                        ? 'border-[#F1F1F1] text-[#F1F1F1]'
                        : 'border-[#0F0F0F] text-[#0F0F0F]'
                      : `border-transparent ${ytMuted} hover:opacity-80`
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* YouTube Tab Content */}
          <div className="p-4 sm:p-8 space-y-8">
            {ytTab === 'home' && (
              <div className="space-y-8">
                {/* Featured Trailer Block */}
                <div
                  className={`grid grid-cols-1 ${
                    device === 'mobile' ? '' : 'md:grid-cols-12'
                  } gap-5 items-center pb-6 border-b ${ytBorder}`}
                >
                  <div
                    className={`${
                      device === 'mobile' ? '' : 'md:col-span-5'
                    } relative aspect-video rounded-xl overflow-hidden bg-[#0D211C]`}
                  >
                    <img
                      src={GENERATED_IMAGES.sleepCabin}
                      alt={config.trailerTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                    <span className="absolute bottom-2.5 right-2.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-mono tabular-nums">
                      3:12
                    </span>
                    <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-medium text-[#E6D5B8]">
                      <BrandMark className="w-4 h-4" color="#E6D5B8" />
                      <span>Channel Trailer</span>
                    </div>
                  </div>
                  <div className={`${device === 'mobile' ? '' : 'md:col-span-7'} space-y-2`}>
                    <p className={`text-xs font-medium ${ytMuted}`}>
                      Spotlight for new visitors
                    </p>
                    <h3 className="text-base sm:text-lg font-semibold leading-snug">
                      {config.trailerTitle}
                    </h3>
                    <p className={`text-xs ${ytMuted} tabular-nums`}>
                      4.8K views · 1 week ago
                    </p>
                    <p className={`text-xs sm:text-sm ${ytMuted} leading-relaxed`}>
                      A gentle three-minute introduction to {config.channelName}: step away from noise, slow your breathing, and explore our sleep cabins and quiet inner-peace sessions.
                    </p>
                  </div>
                </div>

                {/* Videos Shelf */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold">
                      Deep Sleep &amp; Inner Peace Sessions
                    </h3>
                    <button
                      type="button"
                      onClick={() => setYtTab('videos')}
                      className={`text-xs font-medium ${ytMuted} hover:underline whitespace-nowrap shrink-0`}
                    >
                      View all
                    </button>
                  </div>
                  <div
                    className={`grid gap-4 ${
                      device === 'mobile'
                        ? 'grid-cols-1'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    }`}
                  >
                    {SAMPLE_VIDEOS.slice(0, 3).map((vid) => (
                      <article key={vid.id} className="space-y-2.5">
                        <div className="relative aspect-video rounded-xl overflow-hidden bg-[#0D211C]">
                          <img
                            src={vid.imageUrl}
                            alt={vid.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                          <div className="absolute bottom-2.5 left-3 right-14">
                            <p className="text-[10px] font-mono text-[#E6D5B8]">
                              {vid.subtitle}
                            </p>
                          </div>
                          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 text-white text-[11px] font-mono tabular-nums">
                            {vid.duration}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-sm font-medium leading-snug line-clamp-2">
                            {vid.title}
                          </h4>
                          <p className={`text-xs ${ytMuted} tabular-nums`}>
                            {vid.views} · {vid.publishedAgo}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {ytTab === 'videos' && (
              <div
                className={`grid gap-5 ${
                  device === 'mobile'
                    ? 'grid-cols-1'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {SAMPLE_VIDEOS.map((vid) => (
                  <article key={vid.id} className="space-y-2.5">
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-[#0D211C]">
                      <img
                        src={vid.imageUrl}
                        alt={vid.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-14">
                        <p className="text-[10px] font-mono text-[#E6D5B8]">
                          {vid.subtitle}
                        </p>
                      </div>
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 text-white text-[11px] font-mono tabular-nums">
                        {vid.duration}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-medium leading-snug line-clamp-2">
                        {vid.title}
                      </h4>
                      <p className={`text-xs ${ytMuted} tabular-nums`}>
                        {vid.views} · {vid.publishedAgo}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {ytTab === 'playlists' && (
              <div
                className={`grid gap-4 ${
                  device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
                {RECOMMENDED_PLAYLISTS.map((pl, idx) => (
                  <div
                    key={pl.id}
                    className={`p-4 rounded-xl border ${ytBorder} ${ytSurface} space-y-2`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-mono ${ytMuted}`}>
                        Playlist 0{idx + 1}
                      </span>
                      <span className={`text-xs ${ytMuted}`}>{pl.recommendedCount}</span>
                    </div>
                    <h4 className="text-sm font-semibold">{pl.title}</h4>
                    <p className={`text-xs ${ytMuted} leading-relaxed`}>{pl.description}</p>
                    <p className={`text-[11px] font-mono ${ytMuted} pt-1`}>{pl.focus}</p>
                  </div>
                ))}
              </div>
            )}

            {ytTab === 'about' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                <div className="md:col-span-8 space-y-3">
                  <h3 className="text-base font-semibold">Description</h3>
                  <p className={`text-sm ${ytMuted} whitespace-pre-line leading-relaxed`}>
                    {config.aboutDescription}
                  </p>
                </div>
                <div className="md:col-span-4 space-y-5">
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold">Links</h3>
                    <ul className="space-y-2">
                      {config.links.map((link, idx) => (
                        <li key={idx}>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm text-[#3EA6FF] hover:underline"
                          >
                            <span>{link.title}</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={`space-y-2 pt-4 border-t ${ytBorder} text-xs ${ytMuted}`}>
                    <p>Handle: {config.handle}</p>
                    <p>Contact: {config.contactEmail}</p>
                    <p>Location: {config.country}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4-Column Brand Direction & Upload Spec Strip below Preview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
        <div className="p-4 rounded-xl bg-[#11251F] border border-[#E6D5B8]/12 space-y-1.5">
          <p className="text-xs text-[#B3C0B8]">Primary Brand Color</p>
          <div className="flex items-center gap-2.5">
            <span
              className="w-4 h-4 rounded border border-[#E6D5B8]/40 bg-[#0D211C] shrink-0"
              aria-hidden="true"
            />
            <span className="font-mono text-sm text-[#F2ECE1] tabular-nums">#0D211C</span>
          </div>
          <p className="text-xs text-[#B3C0B8]">Deep Forest Green</p>
        </div>

        <div className="p-4 rounded-xl bg-[#11251F] border border-[#E6D5B8]/12 space-y-1.5">
          <p className="text-xs text-[#B3C0B8]">Secondary Accent Color</p>
          <div className="flex items-center gap-2.5">
            <span
              className="w-4 h-4 rounded border border-[#E6D5B8]/40 bg-[#E6D5B8] shrink-0"
              aria-hidden="true"
            />
            <span className="font-mono text-sm text-[#F2ECE1] tabular-nums">#E6D5B8</span>
          </div>
          <p className="text-xs text-[#B3C0B8]">Warm Beige</p>
        </div>

        <div className="p-4 rounded-xl bg-[#11251F] border border-[#E6D5B8]/12 space-y-1.5">
          <p className="text-xs text-[#B3C0B8]">YouTube Brand Files</p>
          <p className="font-mono text-sm text-[#F2ECE1] tabular-nums">4 PNG Assets Ready</p>
          <button
            type="button"
            onClick={() => onNavigateTab('files')}
            className="text-xs font-medium text-[#E6D5B8] hover:underline inline-flex items-center gap-1"
          >
            <span>Open Brand Files Studio</span>
            <Check className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-[#11251F] border border-[#E6D5B8]/12 space-y-1.5">
          <p className="text-xs text-[#B3C0B8]">Studio Configuration</p>
          <p className="font-mono text-sm text-[#F2ECE1] tabular-nums">
            {config.channelKeywords.length} SEO Keywords
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('settings')}
            className="text-xs font-medium text-[#E6D5B8] hover:underline"
          >
            Copy All Studio Settings
          </button>
        </div>
      </div>
    </section>
  );
};
