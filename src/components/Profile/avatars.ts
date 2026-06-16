// Curated set of unique "human" avatars rendered as gradient orbs + emoji.
// Each is identified by a stable id so we can persist a string in the DB.

export interface AvatarOption {
  id: string;
  label: string;
  emoji: string; // human-ish character
  gradient: string; // tailwind classes "from-X to-Y"
  ring: string; // tailwind ring color class
}

export const AVATARS: AvatarOption[] = [
  { id: 'explorer',   label: 'Explorer',    emoji: '🧑‍🚀', gradient: 'from-indigo-500 to-purple-600',   ring: 'ring-indigo-400' },
  { id: 'artist',     label: 'Artist',      emoji: '🧑‍🎨', gradient: 'from-pink-500 to-rose-500',       ring: 'ring-pink-400' },
  { id: 'chef',       label: 'Chef',        emoji: '🧑‍🍳', gradient: 'from-amber-400 to-orange-500',    ring: 'ring-amber-400' },
  { id: 'coder',      label: 'Coder',       emoji: '🧑‍💻', gradient: 'from-slate-700 to-slate-900',     ring: 'ring-slate-500' },
  { id: 'scientist',  label: 'Scientist',   emoji: '🧑‍🔬', gradient: 'from-cyan-400 to-blue-600',       ring: 'ring-cyan-400' },
  { id: 'athlete',    label: 'Athlete',     emoji: '🏃', gradient: 'from-emerald-400 to-teal-600',    ring: 'ring-emerald-400' },
  { id: 'student',    label: 'Student',     emoji: '🧑‍🎓', gradient: 'from-sky-400 to-indigo-500',      ring: 'ring-sky-400' },
  { id: 'teacher',    label: 'Teacher',     emoji: '🧑‍🏫', gradient: 'from-violet-500 to-fuchsia-600',  ring: 'ring-violet-400' },
  { id: 'farmer',     label: 'Farmer',      emoji: '🧑‍🌾', gradient: 'from-lime-500 to-green-600',      ring: 'ring-lime-400' },
  { id: 'pilot',      label: 'Pilot',       emoji: '🧑‍✈️', gradient: 'from-blue-500 to-indigo-700',     ring: 'ring-blue-400' },
  { id: 'detective',  label: 'Detective',   emoji: '🕵️', gradient: 'from-zinc-600 to-zinc-900',       ring: 'ring-zinc-500' },
  { id: 'ninja',      label: 'Ninja',       emoji: '🥷', gradient: 'from-gray-700 to-red-700',        ring: 'ring-red-500' },
  { id: 'royal',      label: 'Royal',       emoji: '🤴', gradient: 'from-yellow-400 to-amber-600',    ring: 'ring-yellow-400' },
  { id: 'queen',      label: 'Queen',       emoji: '👸', gradient: 'from-fuchsia-400 to-pink-600',    ring: 'ring-fuchsia-400' },
  { id: 'magician',   label: 'Magician',    emoji: '🧙', gradient: 'from-purple-600 to-indigo-900',   ring: 'ring-purple-500' },
  { id: 'superhero',  label: 'Superhero',   emoji: '🦸', gradient: 'from-red-500 to-orange-500',      ring: 'ring-red-400' },
  { id: 'vampire',    label: 'Vampire',     emoji: '🧛', gradient: 'from-rose-900 to-black',          ring: 'ring-rose-500' },
  { id: 'fairy',      label: 'Fairy',       emoji: '🧚', gradient: 'from-pink-300 to-violet-400',     ring: 'ring-pink-300' },
  { id: 'mermaid',    label: 'Mermaid',     emoji: '🧜‍♀️', gradient: 'from-teal-400 to-cyan-600',       ring: 'ring-teal-400' },
  { id: 'genie',      label: 'Genie',       emoji: '🧞', gradient: 'from-cyan-500 to-purple-600',     ring: 'ring-cyan-400' },
  { id: 'zombie',     label: 'Zombie',      emoji: '🧟', gradient: 'from-green-700 to-lime-900',      ring: 'ring-green-500' },
  { id: 'cowboy',     label: 'Cowboy',      emoji: '🤠', gradient: 'from-orange-500 to-amber-700',    ring: 'ring-orange-400' },
  { id: 'mage',       label: 'Sage',        emoji: '🧓', gradient: 'from-stone-400 to-stone-700',     ring: 'ring-stone-400' },
  { id: 'baby',       label: 'Rookie',      emoji: '👶', gradient: 'from-rose-200 to-pink-400',       ring: 'ring-rose-300' },
];

export const DEFAULT_AVATAR_ID = 'explorer';

export function getAvatar(id?: string | null): AvatarOption {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0];
}
