import { useEffect, useRef, useState } from 'react';
import { Hand, Scissors, Undo2, Upload, ZoomIn, ZoomOut, Pin, Loader2, Circle, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import { CUT_VIEW, fullOutline, removePhotoBackground, ovalOutline, renderFaceSticker, validOutline, type CutPoint } from '@/lib/faceStickers';

interface Props { onClose: () => void; onSave: (blob: Blob) => Promise<void> }
export function FaceStickerEditor({ onClose, onSave }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [points, setPoints] = useState<CutPoint[]>(ovalOutline);
  const [offset, setOffset] = useState<CutPoint>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState<'move' | 'cut'>('move');
  const [preview, setPreview] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [removing, setRemoving] = useState(false);
  const autoCut = async (f: File | null = file) => {
    if (!f) return; setRemoving(true);
    try { const img = await removePhotoBackground(f); setImage(img); setPoints(fullOutline()); setZoom(1); setOffset({ x: 0, y: 0 }); }
    catch { toast.error('Automatic cut failed. Trace the face instead.'); }
    finally { setRemoving(false); }
  };
  const drag = useRef<{ start: CutPoint; offset: CutPoint } | null>(null);
  useEffect(() => { return () => { if (fileUrl) URL.revokeObjectURL(fileUrl); }; }, [fileUrl]);
  useEffect(() => { return () => { if (preview) URL.revokeObjectURL(preview); }; }, [preview]);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !image) return;
    ctx.clearRect(0, 0, CUT_VIEW, CUT_VIEW);
    const scale = Math.min(CUT_VIEW / image.width, CUT_VIEW / image.height) * zoom;
    ctx.drawImage(image, (CUT_VIEW - image.width * scale) / 2 + offset.x, (CUT_VIEW - image.height * scale) / 2 + offset.y, image.width * scale, image.height * scale);
    const root = getComputedStyle(document.documentElement);
    ctx.fillStyle = `hsl(${root.getPropertyValue('--foreground')} / .42)`;
    ctx.beginPath(); ctx.rect(0, 0, CUT_VIEW, CUT_VIEW);
    points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath(); ctx.fill('evenodd');
    ctx.beginPath(); points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath(); ctx.lineWidth = 3; ctx.strokeStyle = `hsl(${root.getPropertyValue('--sticker-paper')})`; ctx.stroke();
  }, [image, points, offset, zoom]);
  const load = (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) { toast.error('Choose a JPG, PNG, or WebP photo under 20 MB.'); return; }
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { setFileUrl(url); setImage(img); setFile(file); setZoom(1); setOffset({ x: 0, y: 0 }); setPoints(ovalOutline()); setPreview(null); setBlob(null); void autoCut(file); };
    img.onerror = () => { URL.revokeObjectURL(url); toast.error('This photo could not be opened.'); };
    img.src = url;
  };
  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: Math.max(0, Math.min(CUT_VIEW, (e.clientX - r.left) * CUT_VIEW / r.width)), y: Math.max(0, Math.min(CUT_VIEW, (e.clientY - r.top) * CUT_VIEW / r.height)) };
  };
  const cut = async () => {
    if (!image) return;
    try {
      const paper = `hsl(${getComputedStyle(document.documentElement).getPropertyValue('--sticker-paper')})`;
      const result = await renderFaceSticker(image, points, zoom, offset, paper);
      setBlob(result); setPreview(URL.createObjectURL(result));
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not cut the photo.'); }
  };
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <DialogContent className="max-w-md w-[calc(100%-24px)] rounded-lg max-h-[92dvh] overflow-y-auto p-5" onPointerDownOutside={e => busy && e.preventDefault()} onEscapeKeyDown={e => busy && e.preventDefault()}>
      <div className="space-y-1 pr-6"><DialogTitle>Face sticker</DialogTitle><DialogDescription>{preview ? 'Your cutout' : 'Photo · Face cut · Pin'}</DialogDescription></div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Upload sticker photo" onChange={e => { load(e.target.files?.[0]); e.target.value = ''; }} />
      {removing && <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" />Removing background…</p>}
      <div className="sticker-checker mx-auto flex aspect-square w-full max-w-[320px] items-center justify-center overflow-hidden rounded-lg border border-border">
        {preview ? <img src={preview} alt="Face-cut sticker preview" className="h-[85%] w-[85%] object-contain" /> : image ? <canvas ref={canvas} width={CUT_VIEW} height={CUT_VIEW} aria-label="Face cut canvas" className={`w-full touch-none ${mode === 'cut' ? 'cursor-crosshair' : 'cursor-grab'}`}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); drag.current = { start: p, offset }; if (mode === 'cut') setPoints([p]); }}
          onPointerMove={e => { const d = drag.current; if (!d) return; const p = point(e); if (mode === 'cut') setPoints(prev => [...prev, p]); else setOffset({ x: d.offset.x + p.x - d.start.x, y: d.offset.y + p.y - d.start.y }); }}
          onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
        /> : <Button variant="outline" onClick={() => input.current?.click()}><Upload />Choose photo</Button>}
      </div>
      {image && !preview && <>
        <div className="flex justify-center gap-2">
          <Button variant={mode === 'move' ? 'secondary' : 'ghost'} aria-pressed={mode === 'move'} onClick={() => setMode('move')}><Hand />Position</Button>
          <Button variant={mode === 'cut' ? 'secondary' : 'ghost'} aria-pressed={mode === 'cut'} onClick={() => setMode('cut')}><Scissors />Trace face</Button>
          <Button variant="outline" size="icon" title="Auto cut" aria-label="Auto cut" disabled={removing} onClick={() => autoCut()}>{removing ? <Loader2 className="animate-spin" /> : <Wand2 />}</Button>
          <Button variant="outline" size="icon" title="Oval outline" aria-label="Oval outline" onClick={() => setPoints(ovalOutline())}><Circle /></Button>
        </div>
        <div className="flex items-center gap-3"><ZoomOut className="h-4 w-4 text-muted-foreground" /><Slider aria-label="Photo zoom" min={.5} max={4} step={.01} value={[zoom]} onValueChange={v => setZoom(v[0])} /><ZoomIn className="h-4 w-4 text-muted-foreground" /></div>
      </>}
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" disabled={busy} onClick={() => preview ? (setPreview(null), setBlob(null)) : input.current?.click()}>{preview ? <Undo2 /> : <Upload />}{preview ? 'Edit cut' : 'Change photo'}</Button>
        {preview ? <Button disabled={busy} onClick={async () => { if (!blob) return; setBusy(true); try { await onSave(blob); onClose(); } catch { toast.error('Could not pin sticker. Please try again.'); } finally { setBusy(false); } }}>{busy ? <Loader2 className="animate-spin" /> : <Pin />}Pin sticker</Button> : <Button disabled={!image || removing || !validOutline(points)} onClick={cut}><Scissors />Cut face</Button>}
      </div>
    </DialogContent>
  </Dialog>;
}
