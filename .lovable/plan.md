# Solar Pearl premium redesign

## Direction selection
Create three rendered interpretations of the chosen Solar Pearl palette, Instrument Serif headings, Work Sans body text, and adaptive navigation. Keep all features and vary only hierarchy, density, composition, icon treatment, and motion.

## Implementation
- Replace the current floating top navigation with a desktop/tablet icon rail and a compact phone bottom bar.
- Establish a cohesive Solar Pearl token system for light and dark modes, including gradients, surfaces, borders, shadows, and functional colors.
- Restyle the shared application shell, calendar, task surfaces, forms, plans, goals, statistics, notes, focus, and settings through reusable visual primitives.
- Give icons a consistent premium treatment while retaining familiar symbols and accessible labels.
- Preserve all task, reminder, drag-and-drop, sticky note, calendar, export, and notification behavior.

## Verification
Check representative calendar, task, plan, and settings views at phone, tablet, and desktop sizes. Confirm navigation, dialogs, popovers, text fit, contrast, interactions, and build health.

## Technical details
Implement through semantic CSS tokens and shared React components. Keep colors out of feature markup where a theme token can represent the role, respect reduced-motion preferences, and avoid changes to stored data or backend behavior.
