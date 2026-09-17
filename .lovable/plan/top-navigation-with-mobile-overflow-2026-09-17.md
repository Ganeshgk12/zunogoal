# Top Navigation with Mobile Overflow

## What will change
- Move the navigation from the bottom to a floating bar below the existing top status bar.
- On phones, show five primary destination icons plus a **More** button, with no horizontal scrolling.
- Open the remaining destinations in a compact popup grid when **More** is tapped.
- Keep every destination directly visible on tablet and desktop where space permits.
- Reserve space above the page content so the navigation never covers or shrinks the main layout.

## Interaction and accessibility
- Highlight the current destination in both the main bar and popup.
- Close the popup automatically after a destination is selected.
- Keep mobile controls at comfortable touch sizes and label every icon for screen readers.

## Technical details
- Reuse the existing navigation icons, app view state, button styles, and accessible popover component.
- Remove all horizontal overflow and scrolling behavior from navigation.
- Verify the phone layout at the current 393 × 852 viewport and confirm the project builds cleanly.
