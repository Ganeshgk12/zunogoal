import { useEffect, useState } from 'react';

const EVENT = 'goalpath:paper-plane';

/** Fire the paper-plane fly-over from anywhere. */
export function launchPaperPlane(message = 'Invitation sent') {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

// Swoop with a loop, ending past the top-right edge.
const PATH =
  'M -60 620 C 120 470, 260 480, 380 560 S 560 640, 600 500 C 630 380, 520 330, 480 420 C 440 520, 640 560, 820 420 S 1080 160, 1320 -80';

export function PaperPlaneOverlay() {
  const [run, setRun] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => {
    const onLaunch = (e: Event) => {
      const message = (e as CustomEvent<string>).detail;
      setRun({ id: Date.now(), message });
    };
    window.addEventListener(EVENT, onLaunch);
    return () => window.removeEventListener(EVENT, onLaunch);
  }, []);

  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => setRun(null), 3000);
    return () => clearTimeout(t);
  }, [run]);

  if (!run) return null;

  return (
    <div key={run.id} className="pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-live="polite">
      <div className="paper-plane-veil absolute inset-0 bg-background/40 backdrop-blur-[2px]" />
      <svg
        className="absolute inset-0 h-full w-full text-foreground"
        viewBox="0 0 1240 700"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path
          d={PATH}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="10 12"
          className="paper-plane-trail"
          pathLength={1000}
        />
        <g className="paper-plane-body" style={{ offsetPath: `path('${PATH}')` } as React.CSSProperties}>
          {/* Outline paper plane, nose pointing along the path (+x). */}
          <g transform="rotate(0) translate(-30 -22)" fill="hsl(var(--card))" stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
            <path d="M0 14 L64 22 L22 28 Z" />
            <path d="M0 14 L64 22 L26 44 Z" />
            <path d="M22 28 L26 44 L30 31 Z" />
          </g>
        </g>
      </svg>
      <div className="paper-plane-label absolute inset-x-0 bottom-[18%] flex justify-center">
        <span className="rounded-full bg-card px-5 py-2.5 text-sm font-semibold text-foreground shadow-ios-lg">
          {run.message}
        </span>
      </div>
    </div>
  );
}
