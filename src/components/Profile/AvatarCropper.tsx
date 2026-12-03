import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ZoomIn, ZoomOut, RotateCw } from 'lucide-react';

const VIEW = 260;
const OUT = 512;

interface Props {
  file: File;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
}

/** Square crop with drag-to-move, zoom and rotate; exports a 512px JPEG. */
export function AvatarCropper({ file, onCancel, onDone }: Props) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const rotated = rot % 180 !== 0;
  const w = img ? (rotated ? img.height : img.width) : 1;
  const h = img ? (rotated ? img.width : img.height) : 1;
  const base = VIEW / Math.min(w, h);
  const scale = base * zoom;
  const maxX = Math.max(0, (w * scale - VIEW) / 2);
  const maxY = Math.max(0, (h * scale - VIEW) / 2);
  const clamp = (p: { x: number; y: number }) => ({
    x: Math.min(maxX, Math.max(-maxX, p.x)),
    y: Math.min(maxY, Math.max(-maxY, p.y)),
  });
  const p = clamp(pos);

  const exportCrop = () => {
    if (!img) return;
    const c = document.createElement('canvas');
    c.width = OUT;
    c.height = OUT;
    const ctx = c.getContext('2d')!;
    const k = OUT / VIEW;
    ctx.translate(OUT / 2 + p.x * k, OUT / 2 + p.y * k);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(scale * k, scale * k);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    c.toBlob((b) => b && onDone(b), 'image/jpeg', 0.9);
  };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4" role="dialog" aria-label="Edit profile picture">
      <div className="ios-card w-full max-w-sm space-y-4 p-5">
        <h3 className="text-center font-semibold">Edit picture</h3>
        <div
          className="relative mx-auto touch-none select-none overflow-hidden rounded-full bg-muted cursor-grab active:cursor-grabbing"
          style={{ width: VIEW, height: VIEW }}
          onPointerDown={(e) => {
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, px: p.x, py: p.y };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d) setPos(clamp({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y }));
          }}
          onPointerUp={() => (drag.current = null)}
          onWheel={(e) => setZoom((z) => Math.min(4, Math.max(1, z - e.deltaY * 0.002)))}
        >
          {img && (
            <img
              src={img.src}
              alt="Crop preview"
              draggable={false}
              className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
              style={{
                width: img.width,
                height: img.height,
                transform: `translate(-50%, -50%) translate(${p.x}px, ${p.y}px) rotate(${rot}deg) scale(${scale})`,
              }}
            />
          )}
        </div>
        <p className="text-center text-xs text-muted-foreground">Drag to position · use the slider to zoom</p>
        <div className="flex items-center gap-3">
          <ZoomOut className="h-4 w-4 text-muted-foreground" />
          <input
            type="range" min={1} max={4} step={0.01} value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom" className="flex-1 accent-primary"
          />
          <ZoomIn className="h-4 w-4 text-muted-foreground" />
          <button type="button" onClick={() => setRot((r) => (r + 90) % 360)} aria-label="Rotate" className="rounded-lg p-1.5 hover:bg-accent">
            <RotateCw className="h-4 w-4" />
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="flex-1 rounded-xl bg-accent py-2.5 text-sm font-medium">Cancel</button>
          <button type="button" onClick={exportCrop} disabled={!img} className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50">Apply</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
