# Mono grid background and new GoalSprint icon

## What will change
- Extend the landing page’s subtle square grid across every signed-in application screen when Mono theme is selected.
- Preserve the current plain/gradient background for the other visual theme and support both Mono light and dark modes.
- Replace the existing branding with a new mountain, ascending path, and summit flag icon.
- Create correctly rounded, padded favicon and installable-app icon sizes so the mark stays crisp without a visible square edge.
- Use the new icon on the landing and sign-in screens, and update browser/app icon references.

## Technical details
- Add a Mono-only layered grid treatment to the existing application background class using semantic theme colors.
- Keep content cards readable above the grid without changing layouts.
- Derive favicon and PWA icon files from the generated 1024px master, using a transparent rounded mask and safe padding.
- Update image imports and remove stale social-image metadata that should not point to a relative local file.
- Check the result at phone and desktop sizes, including favicon files and the app build.
