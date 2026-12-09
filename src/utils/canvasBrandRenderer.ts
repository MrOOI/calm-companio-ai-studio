import { getJpegQualityLadder } from './channelKit';

export type AvatarStyle = 'forest-emblem' | 'cabin-crest' | 'beige-minimal';
export type WatermarkStyle = 'forest-badge' | 'transparent-beige';
export type ExportFormatPreference = 'auto' | 'jpg';

export interface EncodedAsset {
  blob: Blob;
  dataUrl: string;
  bytes: number;
  mimeType: 'image/png' | 'image/jpeg';
  extension: 'png' | 'jpg';
}

export interface AvatarRenderOptions {
  channelName: string;
  style: AvatarStyle;
  bgImage?: HTMLImageElement | null;
  showCropGuide?: boolean;
}

export interface BannerRenderOptions {
  channelName: string;
  tagline: string;
  pillars: string;
  bgImage?: HTMLImageElement | null;
  showSafeZones?: boolean;
}

export interface WatermarkRenderOptions {
  style: WatermarkStyle;
}

export interface ThumbnailRenderOptions {
  headline: string;
  sublabel: string;
  channelName: string;
  bgImage?: HTMLImageElement | null;
}

const FOREST_DEEP = '#0D211C';
const FOREST_MID = '#15342B';
const WARM_BEIGE = '#E6D5B8';
const WARM_CREAM = '#F4EFE6';

function drawMoonCompanionSymbol(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color: string,
  lineWidth = 3.2
) {
  ctx.save();
  ctx.translate(cx - 32 * scale, cy - 32 * scale);
  ctx.scale(scale, scale);

  // Crescent moon path
  ctx.beginPath();
  ctx.moveTo(36.8, 11.5);
  ctx.bezierCurveTo(25.2, 12.6, 16.2, 22.4, 16.2, 34.3);
  ctx.bezierCurveTo(16.2, 46.9, 26.4, 57.1, 39, 57.1);
  ctx.bezierCurveTo(45.8, 57.1, 51.9, 54.1, 56.1, 49.4);
  ctx.bezierCurveTo(54.3, 50.1, 52.3, 50.5, 50.2, 50.5);
  ctx.bezierCurveTo(38.7, 50.5, 29.4, 41.2, 29.4, 29.7);
  ctx.bezierCurveTo(29.4, 21.8, 33.8, 14.9, 40.3, 11.4);
  ctx.bezierCurveTo(39.2, 11.4, 38, 11.4, 36.8, 11.5);
  ctx.closePath();

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Gentle companion 4-point star
  ctx.beginPath();
  ctx.moveTo(46.5, 14);
  ctx.lineTo(48.4, 19.6);
  ctx.lineTo(54, 21.5);
  ctx.lineTo(48.4, 23.4);
  ctx.lineTo(46.5, 29);
  ctx.lineTo(44.6, 23.4);
  ctx.lineTo(39, 21.5);
  ctx.lineTo(44.6, 19.6);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // Secondary subtle companion star dot
  ctx.beginPath();
  ctx.arc(54.5, 33.5, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.fill();

  ctx.restore();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;
  let dx = 0;
  let dy = 0;

  if (imgRatio > targetRatio) {
    drawH = targetH;
    drawW = targetH * imgRatio;
    dx = (targetW - drawW) / 2;
  } else {
    drawW = targetW;
    drawH = targetW / imgRatio;
    dy = (targetH - drawH) / 2;
  }
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

export function renderAvatarCanvas(
  canvas: HTMLCanvasElement,
  options: AvatarRenderOptions
) {
  const size = 800;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);

  if (options.style === 'cabin-crest' && options.bgImage) {
    drawCoverImage(ctx, options.bgImage, size, size);
    const scrim = ctx.createRadialGradient(400, 400, 60, 400, 400, 480);
    scrim.addColorStop(0, 'rgba(13, 33, 28, 0.72)');
    scrim.addColorStop(1, 'rgba(9, 22, 18, 0.90)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, size, size);
  } else if (options.style === 'beige-minimal') {
    const grad = ctx.createRadialGradient(400, 320, 40, 400, 400, 560);
    grad.addColorStop(0, '#F5EFE4');
    grad.addColorStop(1, '#DFCDAE');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else {
    const grad = ctx.createRadialGradient(400, 320, 40, 400, 400, 560);
    grad.addColorStop(0, FOREST_MID);
    grad.addColorStop(1, '#081512');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const fg = options.style === 'beige-minimal' ? FOREST_DEEP : WARM_BEIGE;
  const subFg = options.style === 'beige-minimal' ? '#24463C' : '#D2C4AB';

  // Subtle concentric sanctuary ring inside circular safe zone
  ctx.beginPath();
  ctx.arc(400, 400, 328, 0, Math.PI * 2);
  ctx.strokeStyle = fg;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Crescent Moon + Companion Star Emblem
  drawMoonCompanionSymbol(ctx, 400, 336, 4.3, fg, 2.8);

  // Wordmark underneath inside circular safe zone
  const label = options.channelName.trim().toUpperCase() || 'CALM COMPANION';
  ctx.fillStyle = fg;
  ctx.font = '500 42px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 400, 528, 560);

  ctx.fillStyle = subFg;
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('INNER PEACE', 400, 580, 420);

  if (options.showCropGuide) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.arc(400, 400, 396, 0, Math.PI * 2, true);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(400, 400, 396, 0, Math.PI * 2);
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = WARM_BEIGE;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
}

export function renderBannerCanvas(
  canvas: HTMLCanvasElement,
  options: BannerRenderOptions
) {
  const width = 2560;
  const height = 1440;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Base deep forest canvas
  ctx.fillStyle = FOREST_DEEP;
  ctx.fillRect(0, 0, width, height);

  if (options.bgImage) {
    drawCoverImage(ctx, options.bgImage, width, height);
  }

  // Atmospheric gradient scrim so center safe-zone text has > 7:1 contrast
  const verticalScrim = ctx.createLinearGradient(0, 0, 0, height);
  verticalScrim.addColorStop(0, 'rgba(11, 26, 22, 0.72)');
  verticalScrim.addColorStop(0.35, 'rgba(11, 26, 22, 0.42)');
  verticalScrim.addColorStop(0.5, 'rgba(11, 26, 22, 0.52)');
  verticalScrim.addColorStop(0.65, 'rgba(11, 26, 22, 0.42)');
  verticalScrim.addColorStop(1, 'rgba(11, 26, 22, 0.80)');
  ctx.fillStyle = verticalScrim;
  ctx.fillRect(0, 0, width, height);

  // Center radial soft spotlight behind typography (inside 1546x423 safe zone)
  const centerGlow = ctx.createRadialGradient(1280, 720, 80, 1280, 720, 760);
  centerGlow.addColorStop(0, 'rgba(13, 33, 28, 0.78)');
  centerGlow.addColorStop(1, 'rgba(13, 33, 28, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, width, height);

  // Draw Safe-Zone Brand Lockup centered at (1280, 720) within 1546x423
  drawMoonCompanionSymbol(ctx, 1280, 594, 1.55, WARM_BEIGE, 3.0);

  const name = (options.channelName.trim() || 'CALM COMPANION').toUpperCase();
  ctx.fillStyle = WARM_CREAM;
  ctx.font = '600 84px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 1280, 698, 1380);

  const tagline = options.tagline.trim() || 'Your peaceful place to unwind.';
  ctx.fillStyle = WARM_BEIGE;
  ctx.font = '400 36px "Fraunces", Georgia, serif';
  ctx.fillText(tagline, 1280, 774, 1340);

  const pillars = options.pillars.trim() || 'SLEEP · RELAX · RECHARGE';
  ctx.fillStyle = 'rgba(242, 236, 225, 0.85)';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(pillars, 1280, 842, 1200);

  if (options.showSafeZones) {
    ctx.save();
    // Desktop crop band (2560 x 423 centered vertically: y = 508.5 to 931.5)
    const bandTop = (1440 - 423) / 2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, 0, width, bandTop);
    ctx.fillRect(0, bandTop + 423, width, bandTop);

    ctx.strokeStyle = 'rgba(230, 213, 184, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 12]);
    ctx.strokeRect(2, bandTop, width - 4, 423);

    // Mobile & All-Devices Safe Zone (1546 x 423 centered: x = 507 to 2053)
    const safeLeft = (2560 - 1546) / 2;
    ctx.strokeStyle = WARM_BEIGE;
    ctx.lineWidth = 4;
    ctx.setLineDash([]);
    ctx.strokeRect(safeLeft, bandTop, 1546, 423);

    // Safe Zone Labels
    ctx.fillStyle = WARM_BEIGE;
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SAFE AREA · ALL DEVICES (1546 × 423 px)', safeLeft + 18, bandTop + 30);
    ctx.fillText('DESKTOP STRIP (2560 × 423 px)', 36, bandTop + 30);
    ctx.fillText('TV FULL CANVAS (2560 × 1440 px)', 36, 54);
    ctx.restore();
  }
}

export function renderWatermarkCanvas(
  canvas: HTMLCanvasElement,
  options: WatermarkRenderOptions
) {
  const size = 150;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);

  if (options.style === 'forest-badge') {
    // Rounded deep forest green badge with subtle warm beige border
    const r = 28;
    ctx.beginPath();
    ctx.moveTo(r, 4);
    ctx.lineTo(size - r, 4);
    ctx.quadraticCurveTo(size - 4, 4, size - 4, r);
    ctx.lineTo(size - 4, size - r);
    ctx.quadraticCurveTo(size - 4, size - 4, size - r, size - 4);
    ctx.lineTo(r, size - 4);
    ctx.quadraticCurveTo(4, size - 4, 4, size - r);
    ctx.lineTo(4, r);
    ctx.quadraticCurveTo(4, 4, r, 4);
    ctx.closePath();

    ctx.fillStyle = FOREST_DEEP;
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 213, 184, 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    drawMoonCompanionSymbol(ctx, 75, 75, 1.5, WARM_BEIGE, 3.4);
  } else {
    drawMoonCompanionSymbol(ctx, 75, 75, 1.85, WARM_BEIGE, 3.4);
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

export function renderThumbnailCanvas(
  canvas: HTMLCanvasElement,
  options: ThumbnailRenderOptions
) {
  const width = 1280;
  const height = 720;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = FOREST_DEEP;
  ctx.fillRect(0, 0, width, height);

  if (options.bgImage) {
    drawCoverImage(ctx, options.bgImage, width, height);
  }

  // Left-and-bottom measured contrast scrim for crisp YouTube feed legibility
  const scrimLeft = ctx.createLinearGradient(0, 0, width * 0.72, 0);
  scrimLeft.addColorStop(0, 'rgba(9, 22, 18, 0.88)');
  scrimLeft.addColorStop(0.55, 'rgba(9, 22, 18, 0.56)');
  scrimLeft.addColorStop(1, 'rgba(9, 22, 18, 0.12)');
  ctx.fillStyle = scrimLeft;
  ctx.fillRect(0, 0, width, height);

  const scrimBottom = ctx.createLinearGradient(0, height * 0.45, 0, height);
  scrimBottom.addColorStop(0, 'rgba(9, 22, 18, 0)');
  scrimBottom.addColorStop(1, 'rgba(9, 22, 18, 0.82)');
  ctx.fillStyle = scrimBottom;
  ctx.fillRect(0, 0, width, height);

  // Subtle top-left brand lockup
  drawMoonCompanionSymbol(ctx, 84, 78, 0.72, WARM_BEIGE, 3.2);
  ctx.fillStyle = WARM_BEIGE;
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    (options.channelName.trim() || 'Calm Companion').toUpperCase(),
    120,
    80
  );

  // Sub-label kicker
  const sub = options.sublabel.trim() || '8 HOURS · NO MID-ROLL ADS';
  ctx.fillStyle = WARM_BEIGE;
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.fillText(sub.toUpperCase(), 64, 412);

  // Main Headline
  ctx.fillStyle = WARM_CREAM;
  ctx.font = '600 66px "Fraunces", Georgia, serif';
  const lines = wrapTextLines(
    ctx,
    options.headline.trim() || 'Quiet Snowfall & Inner Peace',
    760
  );
  lines.forEach((line, idx) => {
    ctx.fillText(line, 64, 486 + idx * 78);
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/jpeg',
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Failed to encode ${mimeType}`));
      },
      mimeType,
      quality
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read blob as data URL'));
    };
    reader.onerror = () => reject(new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

export async function encodeCanvasWithinBudget(
  canvas: HTMLCanvasElement,
  options: { maxBytes: number; format: ExportFormatPreference }
): Promise<EncodedAsset> {
  if (options.format === 'auto') {
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    if (pngBlob.size <= options.maxBytes) {
      return {
        blob: pngBlob,
        dataUrl: await blobToDataUrl(pngBlob),
        bytes: pngBlob.size,
        mimeType: 'image/png',
        extension: 'png',
      };
    }
  }

  const ladder = getJpegQualityLadder();
  let lastBlob: Blob | null = null;
  for (const quality of ladder) {
    const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
    lastBlob = jpgBlob;
    if (jpgBlob.size <= options.maxBytes) {
      return {
        blob: jpgBlob,
        dataUrl: await blobToDataUrl(jpgBlob),
        bytes: jpgBlob.size,
        mimeType: 'image/jpeg',
        extension: 'jpg',
      };
    }
  }

  const fallback = lastBlob ?? (await canvasToBlob(canvas, 'image/jpeg', 0.65));
  return {
    blob: fallback,
    dataUrl: await blobToDataUrl(fallback),
    bytes: fallback.size,
    mimeType: 'image/jpeg',
    extension: 'jpg',
  };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
