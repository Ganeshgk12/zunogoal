import { useCallback, useEffect, useRef, useState } from 'react';
import { Pin, Plus, Check, Trash2, Loader2, RotateCw, Move, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import { FaceStickerEditor } from './FaceStickerEditor';
import { stickerPosition } from '@/lib/faceStickers';
import type { Tables } from '@/integrations/supabase/types';

type Sticker = Tables<'dashboard_stickers'> & { url: string };
interface Props { userId: string; surface: React.RefObject<HTMLDivElement> }
export function DashboardStickers({ userId, surface }: Props) {
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [editor, setEditor] = useState(false);
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const active = stickers.find(s => s.id === selected);
  const drag = useRef<{ id: string; dx: number; dy: number; original: Sticker } | null>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const load = useCallback(async () => {
    setLoading(true); setError(false);
    const { data, error: readError } = await supabase.from('dashboard_stickers').select('*').eq('user_id', userId).order('created_at');
    if (!alive.current) return;
    if (readError) { setError(true); setLoading(false); return; }
    const paths = (data ?? []).map(s => s.image_path);
    const signed = paths.length ? await supabase.storage.from('face-stickers').createSignedUrls(paths, 60 * 60 * 24 * 7) : { data: [], error: null };
    if (!alive.current) return;
    if (signed.error) { setError(true); setLoading(false); return; }
    const urls = new Map((signed.data ?? []).map(s => [s.path, s.signedUrl]));
    setStickers((data ?? []).flatMap(s => { const url = urls.get(s.image_path); return url ? [{ ...s, url }] : []; }));
    setLoading(false);
  }, [userId]);
  useEffect(() => { void load(); }, [load]);
  const persist = async (original: Sticker, patch: Partial<Pick<Sticker, 'x' | 'y' | 'size' | 'rotation'>>) => {
    setSaving(true);
    const { error: writeError } = await supabase.from('dashboard_stickers').update(patch).eq('id', original.id).eq('user_id', userId);
    setSaving(false);
    if (writeError) { setStickers(prev => prev.map(s => s.id === original.id ? original : s)); toast.error('Sticker position was not saved. Please try again.'); }
  };
  const add = async (blob: Blob) => {
    const path = `${userId}/${crypto.randomUUID()}.png`;
    const { error: uploadError } = await supabase.storage.from('face-stickers').upload(path, blob, { contentType: 'image/png' });
    if (uploadError) throw uploadError;
    const signed = await supabase.storage.from('face-stickers').createSignedUrl(path, 60 * 60 * 24 * 7);
    if (signed.error || !signed.data) { await supabase.storage.from('face-stickers').remove([path]); throw signed.error ?? new Error('Photo unavailable'); }
    const rect = surface.current?.getBoundingClientRect();
    const position = stickerPosition((rect?.width ?? 400) * .75, 140 + stickers.length * 25, rect?.width ?? 400, rect?.height ?? 800, 120);
    const { data, error: insertError } = await supabase.from('dashboard_stickers').insert({ user_id: userId, image_path: path, ...position }).select().single();
    if (insertError || !data) { await supabase.storage.from('face-stickers').remove([path]); throw insertError ?? new Error('Save failed'); }
    setStickers(prev => [...prev, { ...data, url: signed.data.signedUrl }]);
    setSelected(data.id); setEditing(true); toast.success('Sticker pinned');
  };
  const remove = async () => {
    if (!active) return;
    setSaving(true);
    const { error: deleteError } = await supabase.from('dashboard_stickers').delete().eq('id', active.id).eq('user_id', userId);
    if (deleteError) toast.error('Could not remove sticker.');
    else {
      setStickers(prev => prev.filter(s => s.id !== active.id)); setSelected(null);
      const { error: cleanupError } = await supabase.storage.from('face-stickers').remove([active.image_path]);
      if (cleanupError) toast.error('Sticker removed; photo cleanup could not finish.');
      else toast.success('Sticker removed');
    }
    setSaving(false);
  };
  const moveTo = (s: Sticker, x: number, y: number) => {
    const rect = surface.current?.getBoundingClientRect();
    if (!rect) return s;
    const position = stickerPosition(x, y, rect.width, rect.height, s.size);
    const next = { ...s, ...position };
    setStickers(prev => prev.map(item => item.id === s.id ? next : item));
    return next;
  };
  return <>
    <div className="relative z-30 mb-3 flex flex-wrap items-center justify-end gap-2">
      {error && <Button variant="ghost" size="sm" onClick={load}><RefreshCw />Retry stickers</Button>}
      {loading && <Loader2 aria-label="Loading stickers" className="h-4 w-4 animate-spin text-muted-foreground" />}
      {stickers.length > 0 && <Button variant={editing ? 'secondary' : 'ghost'} size="sm" disabled={saving} onClick={() => { setEditing(v => !v); setSelected(null); }}>{editing ? <Check /> : <Move />}{editing ? 'Done' : 'Arrange stickers'}</Button>}
      <Button variant="outline" size="sm" disabled={loading || error || saving} onClick={() => setEditor(true)}><Plus />Face sticker</Button>
    </div>
    {editing && active && <div className="sticky top-2 z-40 h-0 overflow-visible"><div className="absolute inset-x-0 top-0 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background/95 px-3 py-2 shadow-lg">
      <Pin className="h-4 w-4 text-primary" /><span className="text-xs font-medium">Sticker size</span>
      <Slider className="w-28" aria-label="Sticker size" min={64} max={240} step={4} disabled={saving} value={[active.size]} onValueChange={v => setStickers(prev => prev.map(s => s.id === active.id ? { ...s, size: v[0] } : s))} onValueCommit={v => { const rect = surface.current?.getBoundingClientRect(); const position = rect ? stickerPosition(active.x * rect.width, active.y * rect.height, rect.width, rect.height, v[0]) : { x: active.x, y: active.y }; setStickers(prev => prev.map(s => s.id === active.id ? { ...s, ...position } : s)); void persist(active, { size: v[0], ...position }); }} />
      <Button variant="ghost" size="icon" title="Rotate sticker" aria-label="Rotate sticker" disabled={saving} onClick={() => { const rotation = active.rotation >= 30 ? -30 : active.rotation + 15; setStickers(prev => prev.map(s => s.id === active.id ? { ...s, rotation } : s)); void persist(active, { rotation }); }}><RotateCw /></Button>
      <Button variant="ghost" size="icon" title="Remove sticker" aria-label="Remove sticker" disabled={saving} className="text-destructive" onClick={remove}><Trash2 /></Button>
      {saving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="Saving sticker" />}
    </div></div>}
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-label="Dashboard stickers">
      {stickers.map(s => <Button key={s.id} variant="ghost" aria-label="Pinned face sticker" aria-pressed={editing && selected === s.id} disabled={saving} title={editing ? 'Move sticker' : undefined}
        className={`absolute h-auto rounded-none bg-transparent p-0 hover:bg-transparent ${editing ? 'pointer-events-auto touch-none cursor-grab active:cursor-grabbing focus-visible:ring-2' : 'pointer-events-none'} ${editing && selected === s.id ? 'ring-2 ring-primary ring-offset-4 ring-offset-background' : ''}`}
        tabIndex={editing ? 0 : -1}
        style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: s.size, height: s.size, transform: `translate(-50%, -50%) rotate(${s.rotation}deg)` }}
        onClick={() => setSelected(s.id)}
        onPointerDown={e => { if (!editing || saving) return; const rect = surface.current?.getBoundingClientRect(); if (!rect) return; e.currentTarget.setPointerCapture(e.pointerId); setSelected(s.id); drag.current = { id: s.id, dx: e.clientX - rect.left - s.x * rect.width, dy: e.clientY - rect.top - s.y * rect.height, original: s }; }}
        onPointerMove={e => { const d = drag.current; const rect = surface.current?.getBoundingClientRect(); if (!d || !rect || d.id !== s.id) return; moveTo(s, e.clientX - rect.left - d.dx, e.clientY - rect.top - d.dy); }}
        onPointerUp={e => { const d = drag.current; const rect = surface.current?.getBoundingClientRect(); drag.current = null; if (!d || !rect || d.id !== s.id) return; const next = moveTo(s, e.clientX - rect.left - d.dx, e.clientY - rect.top - d.dy); void persist(d.original, { x: next.x, y: next.y }); }}
        onPointerCancel={() => { const d = drag.current; drag.current = null; if (d) setStickers(prev => prev.map(item => item.id === d.id ? d.original : item)); }}
        onKeyDown={e => { const rect = surface.current?.getBoundingClientRect(); if (!rect || saving || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const next = moveTo(s, s.x * rect.width + (e.key === 'ArrowLeft' ? -16 : e.key === 'ArrowRight' ? 16 : 0), s.y * rect.height + (e.key === 'ArrowUp' ? -16 : e.key === 'ArrowDown' ? 16 : 0)); void persist(s, { x: next.x, y: next.y }); }}>
        {!loadedImages.has(s.id) && <Loader2 aria-label="Loading sticker photo" className="absolute h-5 w-5 animate-spin text-primary" />}
        <img src={s.url} alt="Face sticker" draggable={false} onLoad={() => setLoadedImages(prev => new Set(prev).add(s.id))} onError={() => toast.error('Sticker photo could not load. Refresh to try again.')} className="pointer-events-none h-full w-full object-contain sticker-cutout" />
      </Button>)}
    </div>
    {editor && <FaceStickerEditor onClose={() => setEditor(false)} onSave={add} />}
  </>;
}
