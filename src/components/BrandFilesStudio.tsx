import React, { useEffect, useRef, useState } from 'react';
import { Download, Eye, EyeOff, Film, Image as ImageIcon, X } from 'lucide-react';
import {
  ChannelConfig,
  GENERATED_IMAGES,
  YOUTUBE_UPLOAD_LIMITS,
  formatFileSize,
  formatYouTubeSettingsDocument,
} from '../utils/channelKit';
import {
  AvatarStyle,
  EncodedAsset,
  ExportFormatPreference,
  WatermarkStyle,
  encodeCanvasWithinBudget,
  loadImageElement,
  renderAvatarCanvas,
  renderBannerCanvas,
  renderThumbnailCanvas,
  renderWatermarkCanvas,
} from '../utils/canvasBrandRenderer';
import { buildZipBlob } from '../utils/zipBuilder';

interface BrandFilesStudioProps {
  config: ChannelConfig;
  onUpdateConfig: (partial: Partial<ChannelConfig>) => void;
  onNavigateVideos?: () => void;
}

type ThumbnailSceneKey =
  | 'bannerScene'
  | 'slarkPrison'
  | 'pudgeBattlefield'
  | 'aiushthaForest';

interface ReadyAsset {
  encoded: EncodedAsset;
  filename: string;
}

const THUMBNAIL_PRESETS: Array<{
  key: ThumbnailSceneKey;
  label: string;
  defaultHeadline: string;
  defaultSublabel: string;
}> = [
  {
    key: 'slarkPrison',
    label: 'Dark Reef Abyss',
    defaultHeadline: '10,000 Locked In. Only 1 Escaped.',
    defaultSublabel: 'SLARK · DARK REEF LORE',
  },
  {
    key: 'pudgeBattlefield',
    label: 'Cursed Battlefield',
    defaultHeadline: 'Why Nothing Rots Here',
    defaultSublabel: 'PUDGE · ENDLESS CARNAGE',
  },
  {
    key: 'aiushthaForest',
    label: 'Primeval Shrine',
    defaultHeadline: 'Only One Soul Hears It',
    defaultSublabel: 'ENCHANTRESS · FOREST LORE',
  },
  {
    key: 'bannerScene',
    label: 'Obsidian Citadel',
    defaultHeadline: 'The Dark Truth Behind Dota',
    defaultSublabel: 'DOTA MYTHOS · DAILY LORE',
  },
];

export const BrandFilesStudio: React.FC<BrandFilesStudioProps> = ({
  config,
  onUpdateConfig,
  onNavigateVideos,
}) => {
  const avatarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bannerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const watermarkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const thumbnailCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [imagesMap, setImagesMap] = useState<Partial<Record<ThumbnailSceneKey, HTMLImageElement>>>({});
  const [imagesLoaded, setImagesLoaded] = useState(false);

  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>('obsidian-crest');
  const [showAvatarCrop, setShowAvatarCrop] = useState(true);

  const [showBannerSafeZones, setShowBannerSafeZones] = useState(true);
  const [bannerFormat, setBannerFormat] = useState<ExportFormatPreference>('jpg');
  const [watermarkStyle, setWatermarkStyle] = useState<WatermarkStyle>('obsidian-badge');

  const [thumbScene, setThumbScene] = useState<ThumbnailSceneKey>('slarkPrison');
  const [thumbHeadline, setThumbHeadline] = useState('10,000 Locked In. Only 1 Escaped.');
  const [thumbSublabel, setThumbSublabel] = useState('SLARK · DARK REEF LORE');

  const [bannerAsset, setBannerAsset] = useState<ReadyAsset | null>(null);
  const [avatarAsset, setAvatarAsset] = useState<ReadyAsset | null>(null);
  const [watermarkAsset, setWatermarkAsset] = useState<ReadyAsset | null>(null);
  const [thumbnailAsset, setThumbnailAsset] = useState<ReadyAsset | null>(null);
  const [zipUrl, setZipUrl] = useState<string>('');

  const [inspectAsset, setInspectAsset] = useState<{
    title: string;
    specs: string;
    asset: ReadyAsset;
  } | null>(null);
  const [downloadStatus, setDownloadStatus] = useState<string>('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      loadImageElement(GENERATED_IMAGES.bannerScene).then((img) => ['bannerScene', img] as const),
      loadImageElement(GENERATED_IMAGES.slarkPrison).then((img) => ['slarkPrison', img] as const),
      loadImageElement(GENERATED_IMAGES.pudgeBattlefield).then((img) => ['pudgeBattlefield', img] as const),
      loadImageElement(GENERATED_IMAGES.aiushthaForest).then((img) => ['aiushthaForest', img] as const),
    ]).then((results) => {
      if (!active) return;
      const loaded: Partial<Record<ThumbnailSceneKey, HTMLImageElement>> = {};
      for (const res of results) {
        if (res.status === 'fulfilled') {
          const [key, img] = res.value;
          loaded[key] = img;
        }
      }
      setImagesMap(loaded);
      setImagesLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!avatarCanvasRef.current) return;
    renderAvatarCanvas(avatarCanvasRef.current, {
      channelName: config.channelName,
      style: avatarStyle,
      bgImage: imagesMap.bannerScene ?? null,
      showCropGuide: showAvatarCrop,
    });

    let cancelled = false;
    const offscreen = document.createElement('canvas');
    renderAvatarCanvas(offscreen, {
      channelName: config.channelName,
      style: avatarStyle,
      bgImage: imagesMap.bannerScene ?? null,
      showCropGuide: false,
    });
    encodeCanvasWithinBudget(offscreen, {
      maxBytes: YOUTUBE_UPLOAD_LIMITS.avatarMaxBytes,
      format: 'auto',
    }).then((encoded) => {
      if (!cancelled) {
        setAvatarAsset({
          encoded,
          filename: `dota-mythos-avatar-800x800.${encoded.extension}`,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [config.channelName, avatarStyle, showAvatarCrop, imagesMap]);

  useEffect(() => {
    if (!bannerCanvasRef.current) return;
    renderBannerCanvas(bannerCanvasRef.current, {
      channelName: config.channelName,
      tagline: config.tagline,
      pillars: config.pillars,
      bgImage: imagesMap.bannerScene ?? null,
      showSafeZones: showBannerSafeZones,
    });

    let cancelled = false;
    const offscreen = document.createElement('canvas');
    renderBannerCanvas(offscreen, {
      channelName: config.channelName,
      tagline: config.tagline,
      pillars: config.pillars,
      bgImage: imagesMap.bannerScene ?? null,
      showSafeZones: false,
    });
    encodeCanvasWithinBudget(offscreen, {
      maxBytes: YOUTUBE_UPLOAD_LIMITS.bannerMaxBytes,
      format: bannerFormat,
    }).then((encoded) => {
      if (!cancelled) {
        setBannerAsset({
          encoded,
          filename: `dota-mythos-banner-2560x1440.${encoded.extension}`,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [config.channelName, config.tagline, config.pillars, showBannerSafeZones, bannerFormat, imagesMap]);

  useEffect(() => {
    if (!watermarkCanvasRef.current) return;
    renderWatermarkCanvas(watermarkCanvasRef.current, { style: watermarkStyle });

    let cancelled = false;
    const offscreen = document.createElement('canvas');
    renderWatermarkCanvas(offscreen, { style: watermarkStyle });
    encodeCanvasWithinBudget(offscreen, {
      maxBytes: YOUTUBE_UPLOAD_LIMITS.watermarkMaxBytes,
      format: 'auto',
    }).then((encoded) => {
      if (!cancelled) {
        setWatermarkAsset({
          encoded,
          filename: `dota-mythos-watermark-150x150.${encoded.extension}`,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [watermarkStyle]);

  useEffect(() => {
    if (!thumbnailCanvasRef.current) return;
    renderThumbnailCanvas(thumbnailCanvasRef.current, {
      headline: thumbHeadline,
      sublabel: thumbSublabel,
      channelName: config.channelName,
      bgImage: imagesMap[thumbScene] ?? null,
    });

    let cancelled = false;
    const offscreen = document.createElement('canvas');
    renderThumbnailCanvas(offscreen, {
      headline: thumbHeadline,
      sublabel: thumbSublabel,
      channelName: config.channelName,
      bgImage: imagesMap[thumbScene] ?? null,
    });
    encodeCanvasWithinBudget(offscreen, {
      maxBytes: YOUTUBE_UPLOAD_LIMITS.thumbnailMaxBytes,
      format: 'jpg',
    }).then((encoded) => {
      if (!cancelled) {
        setThumbnailAsset({
          encoded,
          filename: `dota-mythos-thumbnail-${thumbScene}-1280x720.${encoded.extension}`,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [thumbHeadline, thumbSublabel, thumbScene, config.channelName, imagesMap]);

  useEffect(() => {
    if (!bannerAsset || !avatarAsset || !watermarkAsset || !thumbnailAsset) return;
    let cancelled = false;
    let objectUrl = '';

    Promise.all([
      bannerAsset.encoded.blob.arrayBuffer(),
      avatarAsset.encoded.blob.arrayBuffer(),
      watermarkAsset.encoded.blob.arrayBuffer(),
      thumbnailAsset.encoded.blob.arrayBuffer(),
    ]).then(([bannerBuf, avatarBuf, wmBuf, thumbBuf]) => {
      if (cancelled) return;
      const settingsBytes = new TextEncoder().encode(
        formatYouTubeSettingsDocument(config)
      );
      const zipBlob = buildZipBlob([
        { name: bannerAsset.filename, data: new Uint8Array(bannerBuf) },
        { name: avatarAsset.filename, data: new Uint8Array(avatarBuf) },
        { name: watermarkAsset.filename, data: new Uint8Array(wmBuf) },
        { name: thumbnailAsset.filename, data: new Uint8Array(thumbBuf) },
        { name: 'dota-mythos-youtube-settings.txt', data: settingsBytes },
      ]);
      objectUrl = URL.createObjectURL(zipBlob);
      setZipUrl(objectUrl);
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [bannerAsset, avatarAsset, watermarkAsset, thumbnailAsset, config]);

  const notifyDownload = (message: string) => {
    setDownloadStatus(message);
    setTimeout(() => setDownloadStatus(''), 3400);
  };

  return (
    <section aria-labelledby="brand-files-heading" className="space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono tracking-wider text-[#A4AAB5]">
            YOUTUBE UPLOAD-READY BRAND FILES
          </p>
          <h1
            id="brand-files-heading"
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F3EDE2]"
          >
            Dota Mythos Brand Kit &amp; Cover Studio
          </h1>
          <p className="text-sm sm:text-base text-[#A4AAB5] leading-relaxed">
            Download watermark-free Obsidian &amp; Gold channel art sized and automatically compressed under YouTube Studio&apos;s exact byte limits (Banner &lt; 6 MB, Thumbnail &lt; 2 MB).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {downloadStatus && (
            <span
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-[#E2B76E]"
            >
              {downloadStatus}
            </span>
          )}
          {zipUrl && imagesLoaded ? (
            <a
              href={zipUrl}
              download="dota-mythos-brand-kit.zip"
              onClick={() =>
                notifyDownload('Downloading dota-mythos-brand-kit.zip (all 4 images + settings)')
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-[#E2B76E] text-[#0A0B0E] hover:bg-[#F3EDE2] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download All Brand Files (.zip)</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-[#E2B76E]/60 text-[#0A0B0E] cursor-wait whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Preparing Brand Kit...</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Channel Banner (2560 x 1440 px) */}
      <div className="p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#F3EDE2]">
              01. YouTube Channel Banner
            </h2>
            <p
              data-testid="banner-size-readout"
              className="text-xs font-mono text-[#A4AAB5] tabular-nums"
            >
              2560 × 1440 px · Safe Area 1546 × 423 px ·{' '}
              {bannerAsset
                ? `${bannerAsset.encoded.extension.toUpperCase()} ${formatFileSize(bannerAsset.encoded.bytes)} / 6.00 MB limit`
                : 'Calculating size...'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Banner export format"
              className="inline-flex items-center p-0.5 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20"
            >
              <button
                type="button"
                onClick={() => setBannerFormat('auto')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  bannerFormat === 'auto'
                    ? 'bg-[#E2B76E] text-[#0A0B0E]'
                    : 'text-[#A4AAB5] hover:text-[#F3EDE2]'
                }`}
              >
                Auto (&lt; 6 MB)
              </button>
              <button
                type="button"
                onClick={() => setBannerFormat('jpg')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  bannerFormat === 'jpg'
                    ? 'bg-[#E2B76E] text-[#0A0B0E]'
                    : 'text-[#A4AAB5] hover:text-[#F3EDE2]'
                }`}
              >
                Crisp JPG
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowBannerSafeZones((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#0D0F14] text-[#E2B76E] border border-[#E2B76E]/25 hover:border-[#E2B76E]/55 transition-colors whitespace-nowrap shrink-0"
            >
              {showBannerSafeZones ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hide Safe Zones</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Show Safe Zones</span>
                </>
              )}
            </button>
            {bannerAsset && (
              <a
                href={bannerAsset.encoded.dataUrl}
                download={bannerAsset.filename}
                onClick={() =>
                  notifyDownload(
                    `Downloaded ${bannerAsset.filename} (${formatFileSize(bannerAsset.encoded.bytes)} · Under 6 MB limit)`
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E2B76E] text-[#0A0B0E] hover:bg-[#F3EDE2] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Banner {bannerAsset.encoded.extension.toUpperCase()}</span>
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-lg overflow-hidden border border-[#E2B76E]/20 bg-[#0D0F14]">
            <canvas
              ref={bannerCanvasRef}
              data-testid="banner-canvas"
              className="w-full h-auto block"
            />
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="banner-tagline"
                className="block text-xs font-medium text-[#E2B76E]"
              >
                Banner Tagline
              </label>
              <input
                id="banner-tagline"
                type="text"
                value={config.tagline}
                onChange={(e) => onUpdateConfig({ tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 text-sm text-[#F3EDE2] focus:outline-none focus:border-[#E2B76E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="banner-pillars"
                className="block text-xs font-medium text-[#E2B76E]"
              >
                Single-POV Format Line
              </label>
              <input
                id="banner-pillars"
                type="text"
                value={config.pillars}
                onChange={(e) => onUpdateConfig({ pillars: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 text-sm text-[#F3EDE2] focus:outline-none focus:border-[#E2B76E]"
              />
            </div>

            <div className="pt-2 border-t border-[#E2B76E]/10 text-xs text-[#A4AAB5] space-y-1.5 leading-relaxed">
              <p>
                <strong className="text-[#F3EDE2]">TV View:</strong> Full 2560 × 1440 ruined obsidian stone citadel under storm clouds.
              </p>
              <p>
                <strong className="text-[#F3EDE2]">Mobile &amp; Desktop Safe Zone:</strong> Crest, title, and daily format remain centered inside 1546 × 423 px.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Profile Picture (800 x 800) & Video Watermark (150 x 150) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-[#F3EDE2]">
                02. Channel Profile Picture
              </h2>
              <p className="text-xs font-mono text-[#A4AAB5] tabular-nums">
                800 × 800 px · Circular Crop Safe ·{' '}
                {avatarAsset
                  ? `${avatarAsset.encoded.extension.toUpperCase()} ${formatFileSize(avatarAsset.encoded.bytes)}`
                  : 'Preparing...'}
              </p>
            </div>
            {avatarAsset && (
              <a
                href={avatarAsset.encoded.dataUrl}
                download={avatarAsset.filename}
                onClick={() =>
                  notifyDownload(
                    `Downloaded ${avatarAsset.filename} (${formatFileSize(avatarAsset.encoded.bytes)})`
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E2B76E] text-[#0A0B0E] hover:bg-[#F3EDE2] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Avatar PNG</span>
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-5 flex justify-center">
              <div className="w-48 h-48 rounded-lg overflow-hidden border border-[#E2B76E]/20 bg-[#0D0F14]">
                <canvas
                  ref={avatarCanvasRef}
                  data-testid="avatar-canvas"
                  className="w-full h-full block"
                />
              </div>
            </div>

            <div className="sm:col-span-7 space-y-4">
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#E2B76E]">
                  Avatar Style
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['obsidian-crest', 'Obsidian Crest'],
                      ['bastion-scene', 'Ruined Citadel'],
                      ['gold-minimal', 'Ancient Gold'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAvatarStyle(val)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        avatarStyle === val
                          ? 'bg-[#E2B76E] text-[#0A0B0E] border-[#E2B76E]'
                          : 'bg-[#0D0F14] text-[#A4AAB5] border-[#E2B76E]/20 hover:text-[#F3EDE2]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setShowAvatarCrop((v) => !v)}
                  className="text-xs font-medium text-[#E2B76E] hover:underline"
                >
                  {showAvatarCrop ? 'Hide Circular Crop Preview' : 'Show Circular Crop Preview'}
                </button>
                {avatarAsset && (
                  <button
                    type="button"
                    onClick={() =>
                      setInspectAsset({
                        title: 'Channel Profile Picture',
                        specs: '800 × 800 px · Circular Safe Center',
                        asset: avatarAsset,
                      })
                    }
                    className="text-xs font-medium text-[#A4AAB5] hover:text-[#F3EDE2] hover:underline"
                  >
                    Open Save Preview
                  </button>
                )}
              </div>

              <p className="text-xs text-[#A4AAB5] leading-relaxed">
                High-contrast geometric crest engineered to stand out at tiny Shorts feed &amp; comment-section avatar sizes.
              </p>
            </div>
          </div>
        </div>

        {/* Video Watermark */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-[#F3EDE2]">
                  03. Video Watermark
                </h2>
                <p
                  data-testid="watermark-size-readout"
                  className="text-xs font-mono text-[#A4AAB5] tabular-nums"
                >
                  150 × 150 px · Bottom-Right Overlay ·{' '}
                  {watermarkAsset
                    ? `${watermarkAsset.encoded.extension.toUpperCase()} ${formatFileSize(watermarkAsset.encoded.bytes)}`
                    : 'Preparing...'}
                </p>
              </div>
              {watermarkAsset && (
                <a
                  href={watermarkAsset.encoded.dataUrl}
                  download={watermarkAsset.filename}
                  data-testid="watermark-download-link"
                  onClick={() =>
                    notifyDownload(
                      `Downloaded ${watermarkAsset.filename} (${formatFileSize(watermarkAsset.encoded.bytes)})`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E2B76E] text-[#0A0B0E] hover:bg-[#F3EDE2] transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Watermark PNG</span>
                </a>
              )}
            </div>

            <div className="flex items-center gap-6">
              <div className="w-28 h-28 rounded-lg border border-[#E2B76E]/20 bg-[#0D0F14] flex items-center justify-center p-3 shrink-0">
                <canvas
                  ref={watermarkCanvasRef}
                  data-testid="watermark-canvas"
                  className="hidden"
                />
                {watermarkAsset ? (
                  <img
                    src={watermarkAsset.encoded.dataUrl}
                    alt="Dota Mythos 150x150 video watermark PNG"
                    className="w-20 h-20 block"
                  />
                ) : (
                  <span className="text-[11px] text-[#A4AAB5]">Loading</span>
                )}
              </div>

              <div className="space-y-3">
                <span className="block text-xs font-medium text-[#E2B76E]">
                  Background Mode
                </span>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setWatermarkStyle('obsidian-badge')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border text-left transition-colors ${
                      watermarkStyle === 'obsidian-badge'
                        ? 'bg-[#E2B76E] text-[#0A0B0E] border-[#E2B76E]'
                        : 'bg-[#0D0F14] text-[#A4AAB5] border-[#E2B76E]/20 hover:text-[#F3EDE2]'
                    }`}
                  >
                    Obsidian Gold Badge
                  </button>
                  <button
                    type="button"
                    onClick={() => setWatermarkStyle('transparent-gold')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border text-left transition-colors ${
                      watermarkStyle === 'transparent-gold'
                        ? 'bg-[#E2B76E] text-[#0A0B0E] border-[#E2B76E]'
                        : 'bg-[#0D0F14] text-[#A4AAB5] border-[#E2B76E]/20 hover:text-[#F3EDE2]'
                    }`}
                  >
                    Transparent Ancient Gold
                  </button>
                </div>
                {watermarkAsset && (
                  <button
                    type="button"
                    onClick={() =>
                      setInspectAsset({
                        title: 'Video Watermark (150 × 150 PNG)',
                        specs: 'Right-click image → Save image as… if browser blocks direct download',
                        asset: watermarkAsset,
                      })
                    }
                    className="text-xs font-medium text-[#E2B76E] hover:underline text-left"
                  >
                    Open Save / Right-Click Preview
                  </button>
                )}
              </div>
            </div>
          </div>

          <p className="text-xs text-[#A4AAB5] pt-3 border-t border-[#E2B76E]/10 leading-relaxed">
            Recommended YouTube Studio setting: Display time → <strong className="text-[#F3EDE2]">Entire video</strong>.
          </p>
        </div>
      </div>

      {/* 4. Video Cover / Thumbnail Studio */}
      <div className="p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#F3EDE2]">
              04. Lore Episode Cover &amp; Thumbnail Studio
            </h2>
            <p
              data-testid="thumbnail-size-readout"
              className="text-xs font-mono text-[#A4AAB5] tabular-nums"
            >
              1280 × 720 px · High-Contrast Scrim ·{' '}
              {thumbnailAsset
                ? `${thumbnailAsset.encoded.extension.toUpperCase()} ${formatFileSize(thumbnailAsset.encoded.bytes)} / 2.00 MB limit`
                : 'Calculating size...'}
            </p>
          </div>
          {thumbnailAsset && (
            <a
              href={thumbnailAsset.encoded.dataUrl}
              download={thumbnailAsset.filename}
              onClick={() =>
                notifyDownload(
                  `Downloaded ${thumbnailAsset.filename} (${formatFileSize(thumbnailAsset.encoded.bytes)} · Under 2 MB limit)`
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E2B76E] text-[#0A0B0E] hover:bg-[#F3EDE2] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Download Thumbnail {thumbnailAsset.encoded.extension.toUpperCase()}
              </span>
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-lg overflow-hidden border border-[#E2B76E]/20 bg-[#0D0F14]">
            <canvas
              ref={thumbnailCanvasRef}
              data-testid="thumbnail-canvas"
              className="w-full h-auto block"
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#E2B76E]">
                Dark Fantasy Backdrop Scene
              </span>
              <div className="grid grid-cols-2 gap-2">
                {THUMBNAIL_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => {
                      setThumbScene(preset.key);
                      setThumbHeadline(preset.defaultHeadline);
                      setThumbSublabel(preset.defaultSublabel);
                    }}
                    className={`px-3 py-2 rounded-md text-xs font-medium border text-left transition-colors ${
                      thumbScene === preset.key
                        ? 'bg-[#E2B76E] text-[#0A0B0E] border-[#E2B76E]'
                        : 'bg-[#0D0F14] text-[#A4AAB5] border-[#E2B76E]/20 hover:text-[#F3EDE2]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="thumb-headline"
                className="block text-xs font-medium text-[#E2B76E]"
              >
                Hook Headline (3–6 words max)
              </label>
              <input
                id="thumb-headline"
                type="text"
                value={thumbHeadline}
                onChange={(e) => setThumbHeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 text-sm text-[#F3EDE2] focus:outline-none focus:border-[#E2B76E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="thumb-sublabel"
                className="block text-xs font-medium text-[#E2B76E]"
              >
                Hero / Lore Tag
              </label>
              <input
                id="thumb-sublabel"
                type="text"
                value={thumbSublabel}
                onChange={(e) => setThumbSublabel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/20 text-sm text-[#F3EDE2] focus:outline-none focus:border-[#E2B76E]"
              />
            </div>

            <p className="text-xs text-[#A4AAB5] leading-relaxed">
              The bottom-right corner stays clean so YouTube timestamps never collide with your hook text.
            </p>
          </div>
        </div>
      </div>

      {/* 5. Mastered Generated Videos Link */}
      <div className="p-6 rounded-xl bg-[#12141A] border border-[#E2B76E]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-[#F3EDE2]">
            05. Mastered Lore Shorts Library
          </h2>
          <p className="text-xs text-[#A4AAB5] leading-relaxed">
            All 11 rendered videos (including Slark, Slardar, Bristleback, Night Stalker, Centaur Warrunner, Pudge, and Enchantress) remain ready in <strong className="text-[#F3EDE2]">Generated Videos</strong>.
          </p>
        </div>
        {onNavigateVideos && (
          <button
            type="button"
            onClick={onNavigateVideos}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E2B76E] text-[#0A0B0E] hover:bg-[#F3EDE2] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Film className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Generated Videos</span>
          </button>
        )}
      </div>

      {/* Brand Direction Strip */}
      <div className="p-6 rounded-xl bg-[#0D0F14] border border-[#E2B76E]/12 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 rounded-lg overflow-hidden border border-[#E2B76E]/15 bg-[#0A0B0E] aspect-video flex items-center justify-center">
          <img
            src={GENERATED_IMAGES.userReference}
            alt="Dota Mythos dark fantasy obsidian stone citadel key art"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            onError={(e) => {
              const target = e.currentTarget;
              target.style.display = 'none';
            }}
          />
          <noscript>
            <ImageIcon className="w-6 h-6 text-[#A4AAB5]" />
          </noscript>
        </div>
        <div className="md:col-span-8 space-y-2">
          <p className="text-xs font-mono text-[#A4AAB5]">SINGLE-NICHE BRAND DIRECTION</p>
          <h3 className="text-base font-semibold text-[#F3EDE2]">
            Obsidian Charcoal, Ancient Gold &amp; Cinzel Typography
          </h3>
          <p className="text-sm text-[#A4AAB5] leading-relaxed">
            Replacing mixed cabin imagery with unified dark-fantasy monoliths, underwater prisons, cursed battlefields, and primeval forest shrines tells Dota 2 viewers what your channel delivers within a single glance.
          </p>
        </div>
      </div>

      {/* Direct Image Save Dialog */}
      {inspectAsset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-preview-title"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl bg-[#12141A] border border-[#E2B76E]/25 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="save-preview-title" className="text-base font-semibold text-[#F3EDE2]">
                  {inspectAsset.title}
                </h3>
                <p className="text-xs text-[#A4AAB5] mt-1">{inspectAsset.specs}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectAsset(null)}
                aria-label="Close save preview"
                className="p-1.5 rounded-lg text-[#A4AAB5] hover:text-[#F3EDE2] hover:bg-[#0D0F14]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 rounded-lg bg-[#0D0F14] border border-[#E2B76E]/15 flex items-center justify-center">
              <img
                src={inspectAsset.asset.encoded.dataUrl}
                alt={inspectAsset.title}
                className="max-w-full max-h-60 object-contain"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-mono text-[#A4AAB5]">
                {inspectAsset.asset.filename}
              </span>
              <a
                href={inspectAsset.asset.encoded.dataUrl}
                download={inspectAsset.asset.filename}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E2B76E] text-[#0A0B0E] hover:bg-[#F3EDE2] whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download File</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
