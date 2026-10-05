import { useEffect, useState } from 'react';
import { UserPlus, X, Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { launchPaperPlane } from './PaperPlaneOverlay';

export interface InviteCandidate {
  id: string;
  username: string;
  avatar?: string | null;
}

/** Sends the invite (push + email to the invitee) and plays the paper-plane animation. */
export async function sendTaskInvite(
  taskId: string,
  invitee: InviteCandidate,
  sender: { username: string; avatar?: string | null },
) {
  const { error } = await supabase.functions.invoke('task-invite', {
    body: { action: 'invite', taskId, inviteeId: invitee.id },
  });
  if (error) {
    toast.error(`Could not invite ${invitee.username}. Please try again.`);
    return;
  }
  launchPaperPlane({
    message: `Invitation sent to ${invitee.username}`,
    sender: { name: sender.username, avatar: sender.avatar },
    recipient: { name: invitee.username, avatar: invitee.avatar },
  });
}

export function InvitePicker({
  value,
  onChange,
}: {
  value: InviteCandidate | null;
  onChange: (v: InviteCandidate | null) => void;
}) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<InviteCandidate[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc('search_app_users', { q: term });
      setResults(((data ?? []) as InviteCandidate[]).map((u) => ({ id: u.id, username: u.username, avatar: u.avatar })));
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
        <UserPlus className="h-4 w-4 text-primary" /> Do it together
        <span className="text-xs font-normal text-muted-foreground">(optional)</span>
      </label>

      {value ? (
        <div className="flex items-center justify-between rounded-xl bg-primary/10 px-3 py-2.5">
          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {value.username.charAt(0).toUpperCase()}
            </span>
            {value.username}
          </span>
          <button type="button" onClick={() => onChange(null)} aria-label="Remove person" className="rounded-lg p-1 hover:bg-accent">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by username or exact email"
            maxLength={120}
            className="w-full rounded-xl bg-secondary py-2.5 pl-9 pr-9 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40"
          />
          {loading && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
          {q.trim().length >= 2 && !loading && (
            <div className="mt-1 overflow-hidden rounded-xl border border-border bg-card">
              {results.length === 0 ? (
                <p className="px-3 py-2.5 text-sm text-muted-foreground">No matching people</p>
              ) : (
                results.map((u) => (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => {
                      onChange(u);
                      setQ('');
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-accent"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-bold">
                      {u.username.charAt(0).toUpperCase()}
                    </span>
                    {u.username}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
      {value && (
        <p className="text-xs text-muted-foreground">
          They'll get a notification and an email. Once they accept, you both get this task's reminders.
        </p>
      )}
    </div>
  );
}
