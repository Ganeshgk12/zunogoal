import fantasy from '@/assets/goalmap/fantasy.webp';
import sky from '@/assets/goalmap/sky.webp';
import mountain from '@/assets/goalmap/mountain.webp';
import cyberpunk from '@/assets/goalmap/cyberpunk.webp';
import space from '@/assets/goalmap/space.webp';
import samurai from '@/assets/goalmap/samurai.webp';
import temple from '@/assets/goalmap/temple.webp';
import ocean from '@/assets/goalmap/ocean.webp';
import kingdom from '@/assets/goalmap/kingdom-world.webp';
import checkpoint from '@/assets/goalmap/checkpoint.webp';
import treasure from '@/assets/goalmap/treasure.webp';
import balloon from '@/assets/goalmap/balloon.webp';
import trophy from '@/assets/goalmap/trophy.webp';
import type { ThemeId } from './themes';

export const worldArtwork: Record<ThemeId, string> = { fantasy, sky, mountain, cyberpunk, space, samurai, temple, ocean };
export const gameProps = { checkpoint, treasure, balloon, trophy };
export const kingdomWorld = kingdom;