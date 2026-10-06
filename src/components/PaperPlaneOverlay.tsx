import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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
  anchor?: { top: number; center: number };
}

/** Fire the compact profile-to-profile invitation animation. */
export function launchPaperPlane(detail: FlightDetail) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail }));
}

const PATH = 'M 48 100 C 85 100, 100 30, 160 30 C 225 30, 215 105, 165 86 C 125 70, 215 50, 272 100';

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

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center" aria-live="polite">
      <div
        key={run.id}
        className={`paper-plane-toast w-[min(22rem,calc(100vw-2rem))] ${run.anchor ? 'absolute -translate-x-1/2' : ''}`}
        style={run.anchor ? { top: Math.max(16, run.anchor.top - 208), left: run.anchor.center } : undefined}
      >
        <div className="relative mx-auto aspect-[320/136] w-full">
          <div className="absolute left-0 top-[57%] z-10">
            <AvatarBadge avatarId={run.sender.avatar} name={run.sender.name} size={44} />
          </div>
          <div className="absolute right-0 top-[57%] z-10">
            <AvatarBadge avatarId={run.recipient.avatar} name={run.recipient.name} size={44} />
          </div>
          <svg className="absolute inset-0 h-full w-full text-foreground" viewBox="0 0 320 136" aria-hidden="true">
            <path d={PATH} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeDasharray="5 7" className="paper-plane-trail" pathLength={100} />
            <g className="paper-plane-body">
              <animateMotion dur="1.7s" path={PATH} rotate="auto" fill="freeze" calcMode="paced" />
              <g fill="hsl(var(--card))" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                <path d="M -15 -11 L 18 0 L -15 11 L -8 0 Z" />
                <path d="M -15 -11 L -8 0 L 18 0 M -8 0 L -5 10" />
              </g>
            </g>
          </svg>
        </div>
        <div className="flex items-end justify-between gap-3 text-xs font-semibold text-foreground">
          <span className="max-w-[38%] truncate">{run.sender.name}</span>
          <span className="max-w-[38%] truncate text-right">{run.recipient.name}</span>
        </div>
        <p className="mt-2 text-center text-xs font-semibold text-foreground">{run.message}</p>
      </div>
    </div>,
    document.body,
  );
}
