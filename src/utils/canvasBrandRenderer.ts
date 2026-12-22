import { getJpegQualityLadder } from './channelKit';

export type AvatarStyle = 'obsidian-crest' | 'bastion-scene' | 'gold-minimal';
export type WatermarkStyle = 'obsidian-badge' | 'transparent-gold';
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

const OBSIDIAN_DEEP = '#0A0B0E';
const SLATE_MID = '#161922';
const ANCIENT_GOLD = '#E2B76E';
const PARCHMENT_IVORY = '#F3EDE2';

function drawMythosCrestSymbol(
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

  // Outer Diamond Bastion
  ctx.beginPath();
  ctx.moveTo(32, 6);
  ctx.lineTo(58, 32);
  ctx.lineTo(32, 58);
  ctx.lineTo(6, 32);
  ctx.closePath();

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Inner Split River Cleave
  ctx.beginPath();
  ctx.moveTo(17, 47);
  ctx.lineTo(47, 17);
  ctx.lineCap = 'round';
  ctx.stroke();

  // Twin Lore Relics
  ctx.fillStyle = color;
  ctx.fillRect(21, 21, 6, 6);
  ctx.fillRect(37, 37, 6, 6);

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

  if (options.style === 'bastion-scene' && options.bgImage) {
    drawCoverImage(ctx, options.bgImage, size, size);
    const scrim = ctx.createRadialGradient(400, 400, 60, 400, 400, 480);
    scrim.addColorStop(0, 'rgba(10, 11, 14, 0.72)');
    scrim.addColorStop(1, 'rgba(6, 7, 9, 0.92)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, size, size);
  } else if (options.style === 'gold-minimal') {
    const grad = ctx.createRadialGradient(400, 320, 40, 400, 400, 560);
    grad.addColorStop(0, '#F3DEC0');
    grad.addColorStop(1, '#CE9E53');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else {
    const grad = ctx.createRadialGradient(400, 320, 40, 400, 400, 560);
    grad.addColorStop(0, SLATE_MID);
    grad.addColorStop(1, '#060709');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const fg = options.style === 'gold-minimal' ? OBSIDIAN_DEEP : ANCIENT_GOLD;
  const subFg = options.style === 'gold-minimal' ? '#2B2112' : '#D5CBB8';

  // Subtle concentric ring inside circular safe zone
  ctx.beginPath();
  ctx.arc(400, 400, 328, 0, Math.PI * 2);
  ctx.strokeStyle = fg;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Mythos Ancient Crest Emblem
  drawMythosCrestSymbol(ctx, 400, 332, 4.3, fg, 2.8);

  // Wordmark underneath inside circular safe zone
  const label = options.channelName.trim().toUpperCase() || 'DOTA MYTHOS';
  ctx.fillStyle = fg;
  ctx.font = '700 44px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 400, 526, 560);

  ctx.fillStyle = subFg;
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DAILY LORE SHORTS', 400, 580, 440);

  if (options.showCropGuide) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.arc(400, 400, 396, 0, Math.PI * 2, true);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(400, 400, 396, 0, Math.PI * 2);
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = ANCIENT_GOLD;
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

  ctx.fillStyle = OBSIDIAN_DEEP;
  ctx.fillRect(0, 0, width, height);

  if (options.bgImage) {
    drawCoverImage(ctx, options.bgImage, width, height);
  }

  // Dark fantasy gradient scrim ensuring high contrast inside 1546x423 center band
  const verticalScrim = ctx.createLinearGradient(0, 0, 0, height);
  verticalScrim.addColorStop(0, 'rgba(10, 11, 14, 0.78)');
  verticalScrim.addColorStop(0.35, 'rgba(10, 11, 14, 0.45)');
  verticalScrim.addColorStop(0.5, 'rgba(10, 11, 14, 0.58)');
  verticalScrim.addColorStop(0.65, 'rgba(10, 11, 14, 0.45)');
  verticalScrim.addColorStop(1, 'rgba(10, 11, 14, 0.85)');
  ctx.fillStyle = verticalScrim;
  ctx.fillRect(0, 0, width, height);

  const centerGlow = ctx.createRadialGradient(1280, 720, 80, 1280, 720, 760);
  centerGlow.addColorStop(0, 'rgba(10, 11, 14, 0.82)');
  centerGlow.addColorStop(1, 'rgba(10, 11, 14, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, width, height);

  // Center safe-zone lockup
  drawMythosCrestSymbol(ctx, 1280, 594, 1.55, ANCIENT_GOLD, 3.0);

  const name = (options.channelName.trim() || 'DOTA MYTHOS').toUpperCase();
  ctx.fillStyle = PARCHMENT_IVORY;
  ctx.font = '700 88px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 1280, 698, 1380);

  const tagline = options.tagline.trim() || 'The Dark History Behind Every Hero.';
  ctx.fillStyle = ANCIENT_GOLD;
  ctx.font = '500 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(tagline, 1280, 774, 1340);

  const pillars =
    options.pillars.trim() || 'DAILY LORE SHORTS · 32S SECRETS · CANONICAL DOTA 2';
  ctx.fillStyle = 'rgba(243, 237, 226, 0.85)';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(pillars, 1280, 842, 1240);

  if (options.showSafeZones) {
    ctx.save();
    const bandTop = (1440 - 423) / 2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(0, 0, width, bandTop);
    ctx.fillRect(0, bandTop + 423, width, bandTop);

    ctx.strokeStyle = 'rgba(226, 183, 110, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 12]);
    ctx.strokeRect(2, bandTop, width - 4, 423);

    const safeLeft = (2560 - 1546) / 2;
    ctx.strokeStyle = ANCIENT_GOLD;
    ctx.lineWidth = 4;
    ctx.setLineDash([]);
    ctx.strokeRect(safeLeft, bandTop, 1546, 423);

    ctx.fillStyle = ANCIENT_GOLD;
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

  if (options.style === 'obsidian-badge') {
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

    ctx.fillStyle = OBSIDIAN_DEEP;
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 183, 110, 0.52)';
    ctx.lineWidth = 3;
    ctx.stroke();

    drawMythosCrestSymbol(ctx, 75, 75, 1.5, ANCIENT_GOLD, 3.4);
  } else {
    drawMythosCrestSymbol(ctx, 75, 75, 1.85, ANCIENT_GOLD, 3.4);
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

  ctx.fillStyle = OBSIDIAN_DEEP;
  ctx.fillRect(0, 0, width, height);

  if (options.bgImage) {
    drawCoverImage(ctx, options.bgImage, width, height);
  }

  const scrimLeft = ctx.createLinearGradient(0, 0, width * 0.74, 0);
  scrimLeft.addColorStop(0, 'rgba(8, 9, 12, 0.92)');
  scrimLeft.addColorStop(0.55, 'rgba(8, 9, 12, 0.60)');
  scrimLeft.addColorStop(1, 'rgba(8, 9, 12, 0.14)');
  ctx.fillStyle = scrimLeft;
  ctx.fillRect(0, 0, width, height);

  const scrimBottom = ctx.createLinearGradient(0, height * 0.45, 0, height);
  scrimBottom.addColorStop(0, 'rgba(8, 9, 12, 0)');
  scrimBottom.addColorStop(1, 'rgba(8, 9, 12, 0.86)');
  ctx.fillStyle = scrimBottom;
  ctx.fillRect(0, 0, width, height);

  drawMythosCrestSymbol(ctx, 84, 78, 0.72, ANCIENT_GOLD, 3.2);
  ctx.fillStyle = ANCIENT_GOLD;
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    (options.channelName.trim() || 'Dota Mythos').toUpperCase(),
    120,
    80
  );

  const sub = options.sublabel.trim() || 'DARK REEF · ONLY SURVIVOR';
  ctx.fillStyle = ANCIENT_GOLD;
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.fillText(sub.toUpperCase(), 64, 412);

  ctx.fillStyle = PARCHMENT_IVORY;
  ctx.font = '700 64px "Cinzel", Georgia, serif';
  const lines = wrapTextLines(
    ctx,
    options.headline.trim() || '10,000 Locked In. Only 1 Escaped.',
    780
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
