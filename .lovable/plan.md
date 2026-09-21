# Calendar day status markers

## What will change
- Add a small marker in the corner of each day that has tasks.
- Show a green check when every task for that day is complete.
- Show a red cross when the day has passed with unfinished tasks.
- Show an in-progress clock marker for today while tasks remain.
- Leave future days and days without tasks unmarked.

## Where it appears
- Mobile month calendar day cells.
- Laptop/tablet month calendar day cells.
- Laptop/tablet day and week calendar headers.

## Technical details
- Use one shared status helper and marker component so all calendar views follow identical rules.
- Use existing semantic success, danger, and accent colors and accessible labels.
