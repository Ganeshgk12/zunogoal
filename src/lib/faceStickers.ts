export interface CutPoint { x: number; y: number }
export const CUT_VIEW = 320;
export function ovalOutline(): CutPoint[] {
  return Array.from({ length: 80 }, (_, i) => {
    const angle = i / 80 * Math.PI * 2;
    return { x: 160 + Math.cos(angle) * 100, y: 158 + Math.sin(angle) * 132 };
  });
}
export function stickerPosition(x: number, y: number, width: number, height: number, size: number) {
  const margin = size * 0.72;
  const bound = (v: number, extent: number) => Math.max(Math.min(margin, extent / 2), Math.min(extent - Math.min(margin, extent / 2), v));
  return { x: bound(x, width) / Math.max(1, width), y: bound(y, height) / Math.max(1, height) };
}
export function validOutline(points: CutPoint[]) {
  if (points.length < 3) return false;
  const area = Math.abs(points.reduce((sum, p, i) => {
    const next = points[(i + 1) % points.length];
    return sum + p.x * next.y - next.x * p.y;
  }, 0)) / 2;
  return area > 200;
}
export async function renderFaceSticker(image: HTMLImageElement, points: CutPoint[], zoom: number, offset: CutPoint, paper: string): Promise<Blob> {
  if (!validOutline(points)) throw new Error('Draw a larger face outline.');
  const source = document.createElement('canvas');
  source.width = source.height = CUT_VIEW;
  const ctx = source.getContext('2d');
  if (!ctx) throw new Error('Photo editing is unavailable in this browser.');
  ctx.beginPath();
  points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath(); ctx.clip();
  const scale = Math.min(CUT_VIEW / image.width, CUT_VIEW / image.height) * zoom;
  ctx.drawImage(image, (CUT_VIEW - image.width * scale) / 2 + offset.x, (CUT_VIEW - image.height * scale) / 2 + offset.y, image.width * scale, image.height * scale);
  const px = ctx.getImageData(0, 0, CUT_VIEW, CUT_VIEW).data;
  let minX = CUT_VIEW, minY = CUT_VIEW, maxX = -1, maxY = -1;
  for (let y = 0; y < CUT_VIEW; y++) for (let x = 0; x < CUT_VIEW; x++) if (px[(y * CUT_VIEW + x) * 4 + 3] > 24) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  const w = maxX - minX + 1, h = maxY - minY + 1;
  if (w <= 0 || h <= 0) throw new Error('Choose a face inside the photo.');
  const padding = 10, k = 512 / (Math.max(w, h) + padding * 2);
  const out = document.createElement('canvas');
  out.width = Math.ceil((w + padding * 2) * k); out.height = Math.ceil((h + padding * 2) * k);
  const c = out.getContext('2d');
  if (!c) throw new Error('Photo editing is unavailable.');
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI * 2 / 48;
    c.drawImage(source, minX, minY, w, h, (padding + Math.cos(a) * 5) * k, (padding + Math.sin(a) * 5) * k, w * k, h * k);
  }
  c.globalCompositeOperation = 'source-in'; c.fillStyle = paper; c.fillRect(0, 0, out.width, out.height);
  c.globalCompositeOperation = 'source-over';
  c.drawImage(source, minX, minY, w, h, padding * k, padding * k, w * k, h * k);
  return new Promise((resolve, reject) => out.toBlob(b => b ? resolve(b) : reject(new Error('Could not create the sticker.')), 'image/png'));
}

export function fullOutline(): CutPoint[] {
  return [{ x: 0, y: 0 }, { x: CUT_VIEW, y: 0 }, { x: CUT_VIEW, y: CUT_VIEW }, { x: 0, y: CUT_VIEW }];
}
/** Removes the photo background on-device, keeping the person's hair and face shape. */
export async function removePhotoBackground(file: Blob): Promise<HTMLImageElement> {
  const { removeBackground } = await import('@imgly/background-removal');
  const cut = await removeBackground(file, { output: { format: 'image/png' } });
  const url = URL.createObjectURL(cut);
  return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error('Could not read the cutout.')); img.src = url; });
}
