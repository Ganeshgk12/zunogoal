import React, { useState } from 'react';
import { CloudOff, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Shown when data could not be loaded, so empty lists are not mistaken for lost data. */
export function LoadErrorBanner({ onRetry }: { onRetry: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);

  const retry = async () => {
    setBusy(true);
    try {
      await onRetry();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="alert" className="ios-card mb-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <CloudOff className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Some of your data could not be loaded</p>
          <p className="text-xs text-muted-foreground">
            Your saved data has not been deleted. Check your connection and try again.
          </p>
        </div>
      </div>
      <Button onClick={retry} disabled={busy} className="rounded-xl">
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
        Try again
      </Button>
    </div>
  );
}
