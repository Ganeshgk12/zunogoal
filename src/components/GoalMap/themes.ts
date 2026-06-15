export type ThemeId =
  | 'fantasy'
  | 'sky'
  | 'mountain'
  | 'cyberpunk'
  | 'space'
  | 'samurai'
  | 'temple'
  | 'ocean';

export interface MapTheme {
  id: ThemeId;
  name: string;
  emoji: string;
  /** CSS background (full layer) */
  background: string;
  /** SVG path stroke color */
  pathColor: string;
  /** Glow color for nodes */
  glow: string;
  /** Tailwind text class for headings on this theme */
  ink: string;
  /** Accent gradient for completed nodes */
  nodeGradient: string;
  /** Decoration emojis to float around */
  decorations: string[];
}

export const THEMES: Record<ThemeId, MapTheme> = {
  fantasy: {
    id: 'fantasy',
    name: 'Fantasy Kingdom',
    emoji: '🏰',
    background:
      'radial-gradient(1200px 600px at 20% 10%, rgba(168,85,247,0.25), transparent 60%), radial-gradient(900px 500px at 90% 80%, rgba(236,72,153,0.2), transparent 60%), linear-gradient(180deg, #1b1033 0%, #2a1657 50%, #3a1f6b 100%)',
    pathColor: '#f5d76e',
    glow: 'rgba(245,215,110,0.55)',
    ink: 'text-yellow-100',
    nodeGradient: 'from-fuchsia-500 to-purple-600',
    decorations: ['🏰', '🗡️', '🛡️', '✨', '🐉'],
  },
  sky: {
    id: 'sky',
    name: 'Sky Islands',
    emoji: '☁️',
    background:
      'radial-gradient(900px 500px at 30% 20%, rgba(125,211,252,0.4), transparent 60%), linear-gradient(180deg, #bae6fd 0%, #7dd3fc 50%, #38bdf8 100%)',
    pathColor: '#0369a1',
    glow: 'rgba(14,165,233,0.55)',
    ink: 'text-sky-900',
    nodeGradient: 'from-sky-400 to-indigo-500',
    decorations: ['☁️', '🪂', '🕊️', '🎈', '🌤️'],
  },
  mountain: {
    id: 'mountain',
    name: 'Mountain Climb',
    emoji: '⛰️',
    background:
      'radial-gradient(900px 500px at 20% 80%, rgba(34,197,94,0.25), transparent 60%), linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
    pathColor: '#a3e635',
    glow: 'rgba(132,204,22,0.55)',
    ink: 'text-lime-100',
    nodeGradient: 'from-emerald-500 to-teal-600',
    decorations: ['⛰️', '🏔️', '🥾', '🏕️', '🌲'],
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk City',
    emoji: '🌆',
    background:
      'radial-gradient(900px 500px at 80% 20%, rgba(236,72,153,0.35), transparent 60%), radial-gradient(700px 400px at 10% 80%, rgba(34,211,238,0.35), transparent 60%), linear-gradient(180deg, #0a0a1a 0%, #1a0a2e 100%)',
    pathColor: '#22d3ee',
    glow: 'rgba(34,211,238,0.7)',
    ink: 'text-cyan-100',
    nodeGradient: 'from-fuchsia-500 to-cyan-500',
    decorations: ['🌆', '⚡', '🤖', '💾', '🛸'],
  },
  space: {
    id: 'space',
    name: 'Space Adventure',
    emoji: '🚀',
    background:
      'radial-gradient(800px 400px at 80% 10%, rgba(139,92,246,0.4), transparent 60%), radial-gradient(600px 400px at 20% 90%, rgba(59,130,246,0.3), transparent 60%), linear-gradient(180deg, #020617 0%, #0f172a 100%)',
    pathColor: '#a78bfa',
    glow: 'rgba(167,139,250,0.7)',
    ink: 'text-violet-100',
    nodeGradient: 'from-violet-500 to-indigo-600',
    decorations: ['🚀', '🪐', '⭐', '🌌', '👽'],
  },
  samurai: {
    id: 'samurai',
    name: 'Samurai Path',
    emoji: '⛩️',
    background:
      'radial-gradient(900px 500px at 50% 10%, rgba(244,63,94,0.3), transparent 60%), linear-gradient(180deg, #1c0a0e 0%, #3b0a14 50%, #1c0a0e 100%)',
    pathColor: '#fb7185',
    glow: 'rgba(244,63,94,0.6)',
    ink: 'text-rose-100',
    nodeGradient: 'from-rose-500 to-red-600',
    decorations: ['⛩️', '🌸', '🗾', '🎋', '🏯'],
  },
  temple: {
    id: 'temple',
    name: 'Ancient Temple',
    emoji: '🛕',
    background:
      'radial-gradient(900px 500px at 30% 20%, rgba(234,179,8,0.25), transparent 60%), linear-gradient(180deg, #1a1208 0%, #3a2a10 50%, #2a1d0a 100%)',
    pathColor: '#fbbf24',
    glow: 'rgba(251,191,36,0.6)',
    ink: 'text-amber-100',
    nodeGradient: 'from-amber-500 to-orange-600',
    decorations: ['🛕', '🗿', '🔮', '📜', '🏺'],
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean Expedition',
    emoji: '🌊',
    background:
      'radial-gradient(900px 500px at 50% 20%, rgba(34,211,238,0.3), transparent 60%), linear-gradient(180deg, #082f49 0%, #0c4a6e 50%, #075985 100%)',
    pathColor: '#67e8f9',
    glow: 'rgba(103,232,249,0.6)',
    ink: 'text-cyan-50',
    nodeGradient: 'from-cyan-500 to-blue-600',
    decorations: ['🌊', '🐋', '⚓', '🐙', '🏝️'],
  },
};

export const THEME_LIST = Object.values(THEMES);

export const DIFFICULTY_XP = {
  easy: 10,
  medium: 25,
  hard: 50,
  legendary: 100,
} as const;

export const DIFFICULTY_META = {
  easy: { label: 'Easy', color: 'from-emerald-400 to-emerald-600', emoji: '🌱' },
  medium: { label: 'Medium', color: 'from-amber-400 to-amber-600', emoji: '🔥' },
  hard: { label: 'Hard', color: 'from-rose-400 to-rose-600', emoji: '⚔️' },
  legendary: { label: 'Legendary', color: 'from-fuchsia-400 to-purple-600', emoji: '👑' },
} as const;
