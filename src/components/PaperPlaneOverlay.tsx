import { useEffect, useState } from 'react';
import { AvatarBadge } from './Profile/AvatarBadge';

const EVENT = 'goalpath:paper-plane';

interface FlightPerson {
  name: string;
  avatar?: string | null;
}

interface FlightDetail {
  message: string;
  sender: FlightPerson;
  recipient: FlightPerson;
}

/** Fire the compact profile-to-profile invitation animation. */
export function launchPaperPlane(detail: FlightDetail) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail }));
}

const PATH = 'M 15 54 C 78 5, 145 7, 205 54';

export function PaperPlaneOverlay() {
  const [run, setRun] = useState<(FlightDetail & { id: number }) | null>(null);

  useEffect(() => {
    const onLaunch = (e: Event) => {
      const detail = (e as CustomEvent<FlightDetail>).detail;
      setRun({ id: Date.now(), ...detail });
    };
    window.addEventListener(EVENT, onLaunch);
    return () => window.removeEventListener(EVENT, onLaunch);
  }, []);

  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => setRun(null), 2600);
    return () => clearTimeout(t);
  }, [run]);

  if (!run) return null;

  return (
    <div key={run.id} className="paper-plane-toast pointer-events-none fixed right-3 top-24 z-[100] w-[min(22rem,calc(100vw-1.5rem))]" aria-live="polite">
      <div className="overflow-hidden rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-ios-lg backdrop-blur-xl">
        <div className="relative mx-auto h-[76px] max-w-[280px]">
          <div className="absolute left-0 top-7 z-10">
            <AvatarBadge avatarId={run.sender.avatar} name={run.sender.name} size={44} />
          </div>
          <div className="absolute right-0 top-7 z-10">
            <AvatarBadge avatarId={run.recipient.avatar} name={run.recipient.name} size={44} />
          </div>
          <svg className="absolute left-[38px] top-0 h-[66px] w-[calc(100%-76px)] text-foreground" viewBox="0 0 220 68" preserveAspectRatio="none" aria-hidden="true">
            <path d={PATH} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeDasharray="5 7" className="paper-plane-trail" pathLength={100} />
            <g className="paper-plane-body" style={{ offsetPath: `path('${PATH}')` } as React.CSSProperties}>
              <g transform="translate(-11 -8)" fill="hsl(var(--card))" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                <path d="M1 6 L23 10 L8 14 Z" />
                <path d="M1 6 L23 10 L9 19 Z" />
              </g>
            </g>
          </svg>
        </div>
        <div className="-mt-1 flex items-end justify-between gap-3 text-[10px] font-medium text-muted-foreground">
          <span className="max-w-[38%] truncate">{run.sender.name}</span>
          <span className="max-w-[38%] truncate text-right">{run.recipient.name}</span>
        </div>
        <p className="mt-2 text-center text-xs font-semibold text-foreground">{run.message}</p>
      </div>
    </div>
  );
}
