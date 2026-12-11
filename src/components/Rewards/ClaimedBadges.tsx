import { useMemo, useState } from 'react';
import { Award, ChevronRight, Trophy } from 'lucide-react';
import { format, isValid, parseISO } from 'date-fns';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { badgeCatalog } from './badgeCatalog';

/** Dashboard shelf of badges the user has claimed, with a popup listing all of them. */
export function ClaimedBadges() {
  const { badges, user, setCurrentView } = useApp();
  const [open, setOpen] = useState(false);
  const claimed = useMemo(() => {
    const latest = new Map<string, string>();
    badges.filter(b => b.userId === user?.id).forEach(b => { if (!latest.has(b.type) || b.earnedAt > latest.get(b.type)!) latest.set(b.type, b.earnedAt); });
    return badgeCatalog.filter(b => latest.has(b.type)).map(b => ({ ...b, earnedAt: latest.get(b.type)! })).sort((a, z) => z.earnedAt.localeCompare(a.earnedAt));
  }, [badges, user?.id]);
  const date = (d: string) => isValid(parseISO(d)) ? format(parseISO(d), 'MMM d, yyyy') : '';

  return <section aria-labelledby="claimed-heading" className="relative z-10 mb-4 flex items-center gap-3 rounded-xl border border-border bg-card/90 px-4 py-3 shadow-sm">
    <Trophy className="h-5 w-5 shrink-0 text-ios-yellow" />
    <div className="min-w-0 shrink-0"><h2 id="claimed-heading" className="text-sm font-semibold">Claimed badges</h2><p className="text-xs text-muted-foreground">{claimed.length} of {badgeCatalog.length} collected</p></div>
    <div className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden px-1 py-2">
      {claimed.length ? claimed.slice(0, 8).map((b, i) => <span key={b.type} className="badge-3d h-12 w-12 shrink-0" title={b.label} style={{ animationDelay: `${i * -1.3}s` }}><span className="badge-3d-splash" aria-hidden /><img src={b.image} alt={b.label} width={48} height={48} className="badge-3d-spin h-12 w-12 object-contain" style={{ animationDelay: `${i * -1.3}s` }} /><span className="badge-3d-shine" aria-hidden /></span>)
        : <p className="truncate text-xs text-muted-foreground">Complete tasks to claim your first badge.</p>}
    </div>
    <Button variant="ghost" size="sm" className="shrink-0" onClick={() => claimed.length ? setOpen(true) : setCurrentView('stats')}>{claimed.length ? 'View all' : 'See badges'}<ChevronRight /></Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-2xl rounded-lg">
        <DialogTitle>Your claimed badges</DialogTitle>
        <DialogDescription>{claimed.length} of {badgeCatalog.length} achievements collected</DialogDescription>
        <div className="grid max-h-[60dvh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
          {claimed.map(b => <div key={b.type} className={cn('reward-card reward-earned flex flex-col items-center rounded-lg border p-3 text-center', `reward-tone-${b.tone}`)}>
            <span className="badge-3d h-24 w-24"><span className="badge-3d-splash" aria-hidden /><img src={b.image} alt="" width={96} height={96} className="badge-3d-spin h-24 w-24 object-contain" /><span className="badge-3d-shine" aria-hidden /></span>
            <p className="mt-2 text-sm font-semibold">{b.label}</p>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground"><Award className="h-3 w-3" />{date(b.earnedAt)}</p>
          </div>)}
        </div>
        <Button variant="outline" onClick={() => { setOpen(false); setCurrentView('stats'); }}>Open Stats & Rewards</Button>
      </DialogContent>
    </Dialog>
  </section>;
}
