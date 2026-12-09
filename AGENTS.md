# Project Architecture Decisions

- Main navigation uses shared destination definitions with a compact overflow menu below laptop widths, preventing crowded tablet labels while keeping every screen accessible.

- Calendar daily check-in derives seven-day momentum from existing habit completions and uses the same saved completion action as Habit Tracker, avoiding separate progress storage.

- Stats uses a shared artwork-backed badge catalog and shared achievement rules for progress and eligibility; new achievements unlock only after saved records are confirmed, with deterministic IDs to prevent duplicate awards across tabs.

- Note colors use a fixed semantic palette stored by key, keeping saved notes theme-aware across light and dark modes.
- Shared tasks stay owned by the creator; invitees gain read access via accepted task_invites and complete them only through a server function, so only owners can edit or delete.
- Calendar participant profiles come from a security-definer function scoped to tasks visible to the signed-in user, preventing unrelated profile exposure.
- Invitation flights launch before network requests through a body portal anchored above the task popup, keeping feedback immediate and clear of the form.
- In-app notifications use one Sonner Dynamic Island surface; legacy toast calls are bridged into it to avoid overlapping notification stacks.

- Goal map presentation uses a shared generated world-artwork catalog and token-based game styling; journey animations honor reduced motion and never change XP or unlock rules.
- Journey scenery fills the viewport width and repeats at its original aspect ratio, with alternating reflected tiles to avoid seams; never stretch a single image to the total quest height.
- DialogContent accepts an optional overlay layer class so full-screen experiences can keep dialogs and their backdrops above the scene without changing other dialogs.
- Quick Capture inbox items are stored per user in localStorage until converted into tasks or notes, keeping capture instant and offline-safe.
- Smart Day Planner slotting rules live in src/lib/dayPlanner.ts (pure, tested) and only write time fields via the existing updateTask action.
- Every app notification goes through _shared/push.ts pushToUser, which also mirrors it to the user's saved WhatsApp number (template goalpath_notification, text fallback), so new notification types get WhatsApp automatically.
- Profile pictures are cropped client-side to a 512px square JPEG before upload, keeping stored avatars small and consistent.

- Visual themes use persisted semantic token overrides with separate light and dark palettes, covering shared surfaces, controls, decorative accents, and notifications while preserving status colors and chosen note colors.
- Rebrands preserve the installed-app manifest identity and replace icon URLs with immutable asset pointers, avoiding duplicate installations and stale image caches.
- Dashboard face stickers use client-side traced PNG cutouts in private user-scoped storage and normalized saved placement; arrange mode alone captures pointer input so stickers do not block normal dashboard actions.
- Face stickers remove the photo background on-device (@imgly/background-removal, lazy-loaded) so cutouts follow hair and face shape; tracing stays as a manual fallback.
