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

type ThumbnailSceneKey = 'bannerScene' | 'sleepCabin' | 'forestRain' | 'stillLake';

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
    key: 'bannerScene',
    label: 'Starry Snow Cabin',
    defaultHeadline: 'Quiet Snowfall & Inner Peace',
    defaultSublabel: '8 HOURS · NO MID-ROLL ADS',
  },
  {
    key: 'sleepCabin',
    label: 'Candlelit Cabin Window',
    defaultHeadline: 'Release Overthinking Tonight',
    defaultSublabel: '3 HOURS · DEEP SLEEP',
  },
  {
    key: 'forestRain',
    label: 'Cedar Porch Rain',
    defaultHeadline: 'Gentle Rain in Evergreen Woods',
    defaultSublabel: '2 HOURS · CALM SANCTUARY',
  },
  {
    key: 'stillLake',
    label: 'Moonrise Still Lake',
    defaultHeadline: 'Evening Stillness & Breath',
    defaultSublabel: '20 MIN · INNER PEACE',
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

  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>('forest-emblem');
  const [showAvatarCrop, setShowAvatarCrop] = useState(true);

  const [showBannerSafeZones, setShowBannerSafeZones] = useState(true);
  const [bannerFormat, setBannerFormat] = useState<ExportFormatPreference>('auto');
  const [watermarkStyle, setWatermarkStyle] = useState<WatermarkStyle>('forest-badge');

  const [thumbScene, setThumbScene] = useState<ThumbnailSceneKey>('sleepCabin');
  const [thumbHeadline, setThumbHeadline] = useState('Release Overthinking Tonight');
  const [thumbSublabel, setThumbSublabel] = useState('8 HOURS · NO MID-ROLL ADS');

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

  // Load generated scenes once for high-res canvas compositing
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      loadImageElement(GENERATED_IMAGES.bannerScene).then((img) => ['bannerScene', img] as const),
      loadImageElement(GENERATED_IMAGES.sleepCabin).then((img) => ['sleepCabin', img] as const),
      loadImageElement(GENERATED_IMAGES.forestRain).then((img) => ['forestRain', img] as const),
      loadImageElement(GENERATED_IMAGES.stillLake).then((img) => ['stillLake', img] as const),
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

  // Render & pre-encode Avatar (800x800)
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
          filename: `calm-companion-avatar-800x800.${encoded.extension}`,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [config.channelName, avatarStyle, showAvatarCrop, imagesMap]);

  // Render & pre-encode Banner (2560x1440, strictly < 6 MB)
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
          filename: `calm-companion-banner-2560x1440.${encoded.extension}`,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [config.channelName, config.tagline, config.pillars, showBannerSafeZones, bannerFormat, imagesMap]);

  // Render & pre-encode Watermark (150x150 PNG)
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
          filename: `calm-companion-watermark-150x150.${encoded.extension}`,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [watermarkStyle]);

  // Render & pre-encode Thumbnail (1280x720, strictly < 2 MB)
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
      format: 'auto',
    }).then((encoded) => {
      if (!cancelled) {
        setThumbnailAsset({
          encoded,
          filename: `calm-companion-thumbnail-${thumbScene}-1280x720.${encoded.extension}`,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [thumbHeadline, thumbSublabel, thumbScene, config.channelName, imagesMap]);

  // Pre-build complete ZIP archive whenever all 4 brand files are ready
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
        { name: 'calm-companion-youtube-settings.txt', data: settingsBytes },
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
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono tracking-wider text-[#B3C0B8]">
            YOUTUBE UPLOAD-READY BRAND FILES
          </p>
          <h1
            id="brand-files-heading"
            className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F2ECE1]"
          >
            Brand Image Kit &amp; Asset Studio
          </h1>
          <p className="text-sm sm:text-base text-[#B3C0B8] leading-relaxed">
            Customize and download crisp, watermark-free brand files sized and automatically compressed under YouTube Studio&apos;s strict file-size limits (Banner &lt; 6 MB, Thumbnail &lt; 2 MB).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {downloadStatus && (
            <span
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-[#E6D5B8]"
            >
              {downloadStatus}
            </span>
          )}
          {zipUrl && imagesLoaded ? (
            <a
              href={zipUrl}
              download="calm-companion-brand-kit.zip"
              onClick={() =>
                notifyDownload('Downloading calm-companion-brand-kit.zip (all 4 images + settings)')
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-[#E6D5B8] text-[#0B1A16] hover:bg-[#F2ECE1] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download All Brand Files (.zip)</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-[#E6D5B8]/60 text-[#0B1A16] cursor-wait whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Preparing Brand Kit...</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Channel Banner (2560 x 1440 px) */}
      <div className="p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#F2ECE1]">
              01. YouTube Channel Banner
            </h2>
            <p
              data-testid="banner-size-readout"
              className="text-xs font-mono text-[#B3C0B8] tabular-nums"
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
              className="inline-flex items-center p-0.5 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20"
            >
              <button
                type="button"
                onClick={() => setBannerFormat('auto')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  bannerFormat === 'auto'
                    ? 'bg-[#E6D5B8] text-[#0B1A16]'
                    : 'text-[#B3C0B8] hover:text-[#F2ECE1]'
                }`}
              >
                Auto (&lt; 6 MB)
              </button>
              <button
                type="button"
                onClick={() => setBannerFormat('jpg')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  bannerFormat === 'jpg'
                    ? 'bg-[#E6D5B8] text-[#0B1A16]'
                    : 'text-[#B3C0B8] hover:text-[#F2ECE1]'
                }`}
              >
                Crisp JPG
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowBannerSafeZones((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#0B1A16] text-[#E6D5B8] border border-[#E6D5B8]/25 hover:border-[#E6D5B8]/50 transition-colors whitespace-nowrap shrink-0"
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E6D5B8] text-[#0B1A16] hover:bg-[#F2ECE1] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Banner {bannerAsset.encoded.extension.toUpperCase()}</span>
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-lg overflow-hidden border border-[#E6D5B8]/20 bg-[#0B1A16]">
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
                className="block text-xs font-medium text-[#E6D5B8]"
              >
                Banner Tagline
              </label>
              <input
                id="banner-tagline"
                type="text"
                value={config.tagline}
                onChange={(e) => onUpdateConfig({ tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="banner-pillars"
                className="block text-xs font-medium text-[#E6D5B8]"
              >
                Sub-Pillars Line
              </label>
              <input
                id="banner-pillars"
                type="text"
                value={config.pillars}
                onChange={(e) => onUpdateConfig({ pillars: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
              />
            </div>

            <div className="pt-2 border-t border-[#E6D5B8]/10 text-xs text-[#B3C0B8] space-y-1.5 leading-relaxed">
              <p>
                <strong className="text-[#F2ECE1]">TV View:</strong> Full 2560 × 1440 starry sky and snowy mountain valley.
              </p>
              <p>
                <strong className="text-[#F2ECE1]">Desktop &amp; Mobile Safe Zone:</strong> Brand emblem, title, and tagline remain centered inside 1546 × 423 px so nothing ever clips.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Profile Picture (800 x 800) & Video Watermark (150 x 150) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Picture */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-[#F2ECE1]">
                02. Channel Profile Picture
              </h2>
              <p className="text-xs font-mono text-[#B3C0B8] tabular-nums">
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E6D5B8] text-[#0B1A16] hover:bg-[#F2ECE1] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Avatar PNG</span>
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-5 flex justify-center">
              <div className="w-48 h-48 rounded-lg overflow-hidden border border-[#E6D5B8]/20 bg-[#0B1A16]">
                <canvas
                  ref={avatarCanvasRef}
                  data-testid="avatar-canvas"
                  className="w-full h-full block"
                />
              </div>
            </div>

            <div className="sm:col-span-7 space-y-4">
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#E6D5B8]">
                  Avatar Style
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['forest-emblem', 'Deep Forest'],
                      ['cabin-crest', 'Starry Cabin'],
                      ['beige-minimal', 'Warm Beige'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAvatarStyle(val)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        avatarStyle === val
                          ? 'bg-[#E6D5B8] text-[#0B1A16] border-[#E6D5B8]'
                          : 'bg-[#0B1A16] text-[#B3C0B8] border-[#E6D5B8]/20 hover:text-[#F2ECE1]'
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
                  className="text-xs font-medium text-[#E6D5B8] hover:underline"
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
                    className="text-xs font-medium text-[#B3C0B8] hover:text-[#F2ECE1] hover:underline"
                  >
                    Open Save Preview
                  </button>
                )}
              </div>

              <p className="text-xs text-[#B3C0B8] leading-relaxed">
                Designed with generous inner padding so YouTube&apos;s circular mask frames the moon emblem and wordmark cleanly even at 36px comment sizes.
              </p>
            </div>
          </div>
        </div>

        {/* Video Watermark */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-[#F2ECE1]">
                  03. Video Watermark
                </h2>
                <p
                  data-testid="watermark-size-readout"
                  className="text-xs font-mono text-[#B3C0B8] tabular-nums"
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E6D5B8] text-[#0B1A16] hover:bg-[#F2ECE1] transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Watermark PNG</span>
                </a>
              )}
            </div>

            <div className="flex items-center gap-6">
              {/* Hidden working canvas + direct saveable img preview */}
              <div className="w-28 h-28 rounded-lg border border-[#E6D5B8]/20 bg-[#0B1A16] flex items-center justify-center p-3 shrink-0">
                <canvas
                  ref={watermarkCanvasRef}
                  data-testid="watermark-canvas"
                  className="hidden"
                />
                {watermarkAsset ? (
                  <img
                    src={watermarkAsset.encoded.dataUrl}
                    alt="Calm Companion 150x150 video watermark PNG"
                    className="w-20 h-20 block"
                  />
                ) : (
                  <span className="text-[11px] text-[#B3C0B8]">Loading</span>
                )}
              </div>

              <div className="space-y-3">
                <span className="block text-xs font-medium text-[#E6D5B8]">
                  Background Mode
                </span>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setWatermarkStyle('forest-badge')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border text-left transition-colors ${
                      watermarkStyle === 'forest-badge'
                        ? 'bg-[#E6D5B8] text-[#0B1A16] border-[#E6D5B8]'
                        : 'bg-[#0B1A16] text-[#B3C0B8] border-[#E6D5B8]/20 hover:text-[#F2ECE1]'
                    }`}
                  >
                    Deep Forest Badge
                  </button>
                  <button
                    type="button"
                    onClick={() => setWatermarkStyle('transparent-beige')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border text-left transition-colors ${
                      watermarkStyle === 'transparent-beige'
                        ? 'bg-[#E6D5B8] text-[#0B1A16] border-[#E6D5B8]'
                        : 'bg-[#0B1A16] text-[#B3C0B8] border-[#E6D5B8]/20 hover:text-[#F2ECE1]'
                    }`}
                  >
                    Transparent Warm Beige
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
                    className="text-xs font-medium text-[#E6D5B8] hover:underline text-left"
                  >
                    Open Save / Right-Click Preview
                  </button>
                )}
              </div>
            </div>
          </div>

          <p className="text-xs text-[#B3C0B8] pt-3 border-t border-[#E6D5B8]/10 leading-relaxed">
            Recommended YouTube Studio setting: Display time → <strong className="text-[#F2ECE1]">Entire video</strong>. Tip: you can also right-click the watermark preview above to save directly.
          </p>
        </div>
      </div>

      {/* 4. Video Thumbnail Generator (1280 x 720 px) */}
      <div className="p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#F2ECE1]">
              04. Reusable Video Thumbnail Studio
            </h2>
            <p
              data-testid="thumbnail-size-readout"
              className="text-xs font-mono text-[#B3C0B8] tabular-nums"
            >
              1280 × 720 px · 16:9 High-Contrast Scrim ·{' '}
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E6D5B8] text-[#0B1A16] hover:bg-[#F2ECE1] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Download Thumbnail {thumbnailAsset.encoded.extension.toUpperCase()}
              </span>
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-lg overflow-hidden border border-[#E6D5B8]/20 bg-[#0B1A16]">
            <canvas
              ref={thumbnailCanvasRef}
              data-testid="thumbnail-canvas"
              className="w-full h-auto block"
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#E6D5B8]">
                Sanctuary Backdrop Scene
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
                        ? 'bg-[#E6D5B8] text-[#0B1A16] border-[#E6D5B8]'
                        : 'bg-[#0B1A16] text-[#B3C0B8] border-[#E6D5B8]/20 hover:text-[#F2ECE1]'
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
                className="block text-xs font-medium text-[#E6D5B8]"
              >
                Thumbnail Headline (2–5 words recommended)
              </label>
              <input
                id="thumb-headline"
                type="text"
                value={thumbHeadline}
                onChange={(e) => setThumbHeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="thumb-sublabel"
                className="block text-xs font-medium text-[#E6D5B8]"
              >
                Session Sub-Label
              </label>
              <input
                id="thumb-sublabel"
                type="text"
                value={thumbSublabel}
                onChange={(e) => setThumbSublabel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/20 text-sm text-[#F2ECE1] focus:outline-none focus:border-[#E6D5B8]"
              />
            </div>

            <p className="text-xs text-[#B3C0B8] leading-relaxed">
              The bottom-right corner stays uncluttered so YouTube&apos;s duration timestamp never overlaps your title.
            </p>
          </div>
        </div>
      </div>

      {/* 5. Dedicated Generated Videos Shortcut */}
      <div className="p-6 rounded-xl bg-[#11251F] border border-[#E6D5B8]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-[#F2ECE1]">
            05. Mastered Generated Videos
          </h2>
          <p className="text-xs text-[#B3C0B8] leading-relaxed">
            All 6 mastered videos (Slark, Slardar, Bristleback, Peaceful Christmas, Cabin Trailer, and Cabin Loop) now have their own separate sections in the <strong className="text-[#F2ECE1]">Generated Videos</strong> menu.
          </p>
        </div>
        {onNavigateVideos && (
          <button
            type="button"
            onClick={onNavigateVideos}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E6D5B8] text-[#0B1A16] hover:bg-[#F2ECE1] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Film className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Generated Videos</span>
          </button>
        )}
      </div>

      {/* Reference Brand Alignment Strip */}
      <div className="p-6 rounded-xl bg-[#0E201B] border border-[#E6D5B8]/12 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 rounded-lg overflow-hidden border border-[#E6D5B8]/15 bg-[#0B1A16] aspect-video flex items-center justify-center">
          <img
            src={GENERATED_IMAGES.userReference}
            alt="Original Calm Companion brand direction moodboard"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            onError={(e) => {
              const target = e.currentTarget;
              target.style.display = 'none';
            }}
          />
          <noscript>
            <ImageIcon className="w-6 h-6 text-[#B3C0B8]" />
          </noscript>
        </div>
        <div className="md:col-span-8 space-y-2">
          <p className="text-xs font-mono text-[#B3C0B8]">BRAND DIRECTION ALIGNMENT</p>
          <h3 className="text-base font-semibold text-[#F2ECE1]">
            Watermark-Free Custom Artwork Built from Your Brand Sheet
          </h3>
          <p className="text-sm text-[#B3C0B8] leading-relaxed">
            Your uploaded direction established Deep Forest Green, Warm Beige, minimal editorial typography, and the Moon + Companion Star mark. Every downloadable asset above replaces stock watermarks with bespoke starry-cabin, snowfall, rain, and lakeside scenes ready for commercial YouTube publishing.
          </p>
        </div>
      </div>

      {/* Direct Image Save Fallback Dialog */}
      {inspectAsset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-preview-title"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl bg-[#11251F] border border-[#E6D5B8]/25 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="save-preview-title" className="text-base font-semibold text-[#F2ECE1]">
                  {inspectAsset.title}
                </h3>
                <p className="text-xs text-[#B3C0B8] mt-1">{inspectAsset.specs}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectAsset(null)}
                aria-label="Close save preview"
                className="p-1.5 rounded-lg text-[#B3C0B8] hover:text-[#F2ECE1] hover:bg-[#0B1A16]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 rounded-lg bg-[#0B1A16] border border-[#E6D5B8]/15 flex items-center justify-center">
              <img
                src={inspectAsset.asset.encoded.dataUrl}
                alt={inspectAsset.title}
                className="max-w-full max-h-60 object-contain"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-mono text-[#B3C0B8]">
                {inspectAsset.asset.filename}
              </span>
              <a
                href={inspectAsset.asset.encoded.dataUrl}
                download={inspectAsset.asset.filename}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E6D5B8] text-[#0B1A16] hover:bg-[#F2ECE1] whitespace-nowrap shrink-0"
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
