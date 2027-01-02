import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Keeps the menu working when one screen fails, for example when its code cannot be downloaded. */
export class ScreenBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error('Screen failed:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="ios-card mx-auto max-w-md p-6 text-center">
        <p className="font-semibold text-foreground">This screen could not be opened</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Check your connection, then reload to get the latest version.
        </p>
        <Button className="mt-4 rounded-xl" onClick={() => window.location.reload()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Reload
        </Button>
      </div>
    );
  }
}

export function ScreenLoading() {
  return <div role="status" className="animate-pulse py-16 text-center text-sm text-muted-foreground">Loading…</div>;
}
