import fantasy from '@/assets/goalmap/fantasy.jpg';
import sky from '@/assets/goalmap/sky.jpg';
import mountain from '@/assets/goalmap/mountain.jpg';
import cyberpunk from '@/assets/goalmap/cyberpunk.jpg';
import space from '@/assets/goalmap/space.jpg';
import samurai from '@/assets/goalmap/samurai.jpg';
import temple from '@/assets/goalmap/temple.jpg';
import ocean from '@/assets/goalmap/ocean.jpg';
import kingdom from '@/assets/goalmap/kingdom-world.jpg';
import checkpoint from '@/assets/goalmap/checkpoint.png';
import treasure from '@/assets/goalmap/treasure.png';
import balloon from '@/assets/goalmap/balloon.png';
import trophy from '@/assets/goalmap/trophy.png';
import type { ThemeId } from './themes';

export const worldArtwork: Record<ThemeId, string> = { fantasy, sky, mountain, cyberpunk, space, samurai, temple, ocean };
export const gameProps = { checkpoint, treasure, balloon, trophy };
export const kingdomWorld = kingdom;