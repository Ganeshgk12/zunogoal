import React from 'react';

type IconProps = React.SVGProps<SVGSVGElement>;

const base = (props: IconProps) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.3,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  ...props,
});

export const CalendarGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3" y="5" width="18" height="16" rx="4" />
    <path d="M3 10h18M8 3v4M16 3v4" />
    <path d="M8 15h.01M12 15h.01M16 15h.01" />
  </svg>
);

export const TimelineGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 6h10M4 12h16M4 18h7" />
    <circle cx="17" cy="6" r="2.2" fill="currentColor" stroke="none" />
    <circle cx="13" cy="18" r="2.2" fill="currentColor" stroke="none" />
  </svg>
);

export const TasksGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 7l2 2 3.5-3.5" />
    <path d="M4 17l2 2 3.5-3.5" />
    <path d="M13 7.5h7M13 17.5h7" />
  </svg>
);

export const HabitsGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20 5.5A5.5 5.5 0 0 0 12 6a5.5 5.5 0 0 0-8 7.4L12 21l8-7.6a5.5 5.5 0 0 0 0-7.9Z" />
  </svg>
);

export const MapGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m3 7 6-2.5 6 2.5 6-2.5v12.5L15 19.5 9 17l-6 2.5Z" />
    <path d="M9 4.5V17M15 7v12.5" />
  </svg>
);

export const FocusGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 2M9 2h6" />
  </svg>
);

export const NotesGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 3h9l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </svg>
);

export const QuotesGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 6C6 7 4.5 9.5 4.5 13v5H10v-6H8c0-2 .5-3.5 2.5-4.5Z" />
    <path d="M18.5 6C15.5 7 14 9.5 14 13v5h5.5v-6h-2c0-2 .5-3.5 2.5-4.5Z" />
  </svg>
);

export const StatsGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M5 20V11M12 20V4M19 20v-6" />
  </svg>
);

export const SettingsGlyph = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M19.4 14.5a1.7 1.7 0 0 0 .35 1.9l.05.05a2 2 0 1 1-2.85 2.85l-.05-.05a1.7 1.7 0 0 0-1.9-.35 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.12a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.9.35l-.05.05A2 2 0 1 1 4.1 16.9l.05-.05a1.7 1.7 0 0 0 .35-1.9 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.12a1.7 1.7 0 0 0 1.55-1.1 1.7 1.7 0 0 0-.35-1.9l-.05-.05A2 2 0 1 1 7.1 4.1l.05.05a1.7 1.7 0 0 0 1.9.35H9.2a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.12a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.9-.35l.05-.05a2 2 0 1 1 2.85 2.85l-.05.05a1.7 1.7 0 0 0-.35 1.9v.05a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.12a1.7 1.7 0 0 0-1.48 1Z" />
  </svg>
);
