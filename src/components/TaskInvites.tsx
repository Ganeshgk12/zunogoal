import { useCallback, useEffect, useState } from 'react';
import { Check, X, Users } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useApp } from '@/contexts/AppContext';

interface PendingInvite {
  invite_id: string;
  task_title: string;
  task_date: string;
  task_time: string | null;
  task_end_time: string | null;
  inviter_name: string | null;
}

/** Shows pending task invitations and handles Accept/Decline links from emails. */
export function TaskInvites() {
  const { refreshTasks } = useApp();
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('my_pending_invites');
    setInvites((data ?? []) as PendingInvite[]);
  }, []);

  useEffect(() => {
    void load();
    const onFocus = () => void load();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  // Accept / decline straight from the email buttons.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('invite_token');
    const action = params.get('invite_action');
    if (!token || !action) return;
    window.history.replaceState({}, '', window.location.pathname);
    (async () => {
      const { data, error } = await supabase.functions.invoke('task-invite', {
        body: { action: 'respond-token', token, accept: action === 'accept' },
      });
      if (error) return toast.error('That invitation link is no longer valid.');
      if (data?.already) toast.info(`You already ${data.status} this invitation.`);
      else toast.success(action === 'accept' ? 'Task added to your plan' : 'Invitation declined');
      await refreshTasks();
      await load();
    })();
  }, [refreshTasks, load]);

  const respond = async (id: string, accept: boolean) => {
    setBusy(id);
    const { error } = await supabase.functions.invoke('task-invite', {
      body: { action: 'respond', inviteId: id, accept },
    });
    setBusy(null);
    if (error) return toast.error('Could not respond. Please try again.');
    toast.success(accept ? 'Task added to your plan' : 'Invitation declined');
    setInvites((prev) => prev.filter((i) => i.invite_id !== id));
    if (accept) await refreshTasks();
  };

  if (invites.length === 0) return null;

  return (
    <div className="mb-4 space-y-2">
      {invites.map((inv) => (
        <div key={inv.invite_id} className="ios-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {inv.inviter_name ?? 'Someone'} invited you to “{inv.task_title}”
              </p>
              <p className="text-xs text-muted-foreground">
                {inv.task_date}
                {inv.task_time ? ` · ${inv.task_time}${inv.task_end_time ? ` – ${inv.task_end_time}` : ''}` : ' · All day'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              disabled={busy === inv.invite_id}
              onClick={() => respond(inv.invite_id, false)}
              className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-secondary px-4 py-2 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-50 sm:flex-none"
            >
              <X className="h-4 w-4" /> Decline
            </button>
            <button
              disabled={busy === inv.invite_id}
              onClick={() => respond(inv.invite_id, true)}
              className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 sm:flex-none"
            >
              <Check className="h-4 w-4" /> Accept
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
