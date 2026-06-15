# Goal Map — Gamified Journey Feature

A new "Map" section that turns goals into a visual, game-like adventure with themed worlds, level checkpoints, progression unlocking, XP, celebrations, and a permanent journey archive.

## 1. Navigation
- Add `map` to `ViewType` and a new Dock item (Map icon, gradient `from-ios-purple to-ios-blue`) between Habits and Focus.
- Route inside `Dashboard.renderView()` → `<GoalMapView />`.

## 2. Database (Lovable Cloud)
Three new tables, all RLS-scoped to `auth.uid()`:

**`goal_maps`**
- name, description, final_destination, due_date, category, difficulty (`easy|medium|hard|legendary`), theme (`fantasy|sky|mountain|cyberpunk|space|samurai|temple|ocean`), cover_color, status (`active|completed|archived`), started_at, completed_at, xp_earned.

**`goal_map_levels`**
- map_id, level_number, title, description, reward_badge, notes, completion_criteria, status (`locked|available|in_progress|completed`), completed_at.

**`goal_map_memories`** (auto-created on map completion)
- map_id snapshot, name, theme, started_at, completed_at, total_levels, time_taken_days, achievement_card_data (jsonb), timeline (jsonb).

All tables: GRANTs to `authenticated` + `service_role`, RLS policies, `updated_at` trigger.

## 3. Components (`src/components/GoalMap/`)
- `GoalMapView.tsx` — main view: tabs (Active / Completed / Memories), stats header (Total XP, Maps Completed, Levels Completed, Streak), grid of map cards, "Create New Map" CTA.
- `CreateMapWizard.tsx` — 3-step modal: Basic Info → Theme Picker → Levels Builder (add/edit/delete/reorder via @dnd-kit, already in project or install).
- `MapCard.tsx` — preview card with theme art, progress ring, due date, difficulty badge.
- `MapJourneyView.tsx` — full-screen themed map with curved SVG pathway, level nodes as checkpoints (locked/available/in-progress/completed), animated path fill, floating decorations.
- `LevelNode.tsx` — checkpoint with number, title, status icon, glow when available, lock icon when locked, checkmark when completed; click opens detail.
- `LevelDetailSheet.tsx` — bottom sheet/dialog showing description, criteria, notes, reward; "Complete Level" button (only on available/in-progress).
- `JourneyCompleteCelebration.tsx` — fullscreen confetti + fireworks + achievement card with stats; saves memory row.
- `JourneyMemoryCard.tsx` + `MemoryTimeline.tsx` — scrapbook view of completed journeys with timeline.
- `themes.ts` — theme config (gradients, path color, decorations, node styling, background SVG/CSS).

## 4. Progression Logic
- On map create: level 1 → `available`, rest → `locked`.
- Complete level → mark `completed`, set `completed_at`, unlock next (`available`), recalc % and XP.
- Difficulty XP: Easy 10, Medium 25, Hard 50, Legendary 100 per level.
- Final level complete → set map `status=completed`, `completed_at`, insert memory row, trigger celebration.
- Locked levels: node disabled, tap shows "Complete previous level first" toast.

## 5. Animations
- Framer Motion already in project? If not, install `framer-motion`.
- Path: animated `stroke-dashoffset` SVG draw.
- Nodes: spring scale-in, pulse glow on `available`, bounce on completion.
- Celebration: reuse `CelebrationPopup` confetti pattern + extend with fireworks.
- Page transitions with `AnimatePresence`.

## 6. Theme System (visual variety per map)
Each theme defines:
- Background gradient/image
- Path SVG style (color, glow, dash)
- Node skin (castle, cloud, peak, neon hex, planet, torii, lantern, buoy)
- Decoration sprites (CSS/SVG, floating animation)
- Accent color tokens (HSL, added to map view scope only — no global token changes)

## 7. Responsive
- Mobile: vertical scrolling pathway (curved S-shape down), single column.
- Tablet/Desktop: zigzag horizontal-friendly pathway with parallax background.
- All using existing semantic tokens + theme-scoped accents.

## Technical Details
- Migration call → wait for approval → regenerate types.
- New hooks: `useGoalMaps`, `useGoalMapLevels(mapId)`, `useCompleteLevel`.
- Realtime not required; React Query invalidation after mutations is enough.
- Reuse `useSoundEffects.playCelebration` for victory; add new `playLevelUp` (optional, reuse existing if no asset).
- Drag-reorder: use existing dnd-kit if present, else add `@dnd-kit/core` + `@dnd-kit/sortable`.
- Memory: add a `mem://features/goal-map` entry summarizing the system and update index.

## Scope guard
- Keep this isolated under `Map` view; no changes to calendar/tasks/habits behavior (respects "feature hierarchy" rule).
- No retroactive completion, no skipping — matches existing task lifecycle philosophy.
