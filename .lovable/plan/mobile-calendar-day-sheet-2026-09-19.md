# Mobile calendar day sheet

## What will change
- On phones, open the Calendar in a compact month view so the complete month fits without horizontal scrolling.
- Keep the existing Day, Week, and Month calendar experience unchanged on tablets and laptops.
- A normal tap on a mobile date opens a draggable bottom sheet covering about half the screen.
- The sheet shows the selected date and that day’s tasks in time order, including all-day items and start–end times.
- Tapping a task in the sheet opens its existing task details/edit screen; an Add button creates another task for that date.
- Pressing and holding a mobile date opens the existing add-task popup directly, without also opening the day sheet.
- Show task indicators on calendar dates using the application’s existing task colors and Mono styling.

## Interaction details
- Use a touch-friendly long-press threshold with cancellation when the finger moves, so month swiping and normal taps remain reliable.
- Make the bottom sheet dismissible by dragging down, tapping outside, or using its close control.
- Keep the mobile calendar and sheet clear of the top navigation and safe areas.

## Technical details
- Add a focused mobile month calendar and selected-day sheet component using the existing drawer control.
- Reuse existing task data, date formatting, task colors, and task popup behavior; no backend or data changes.
- Switch only below the existing mobile breakpoint and preserve the current calendar components for larger screens.
- Verify phone tap, long-press, sheet dismissal, task opening, month navigation, and no horizontal overflow.
