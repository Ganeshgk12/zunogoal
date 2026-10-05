# Compact shared-task profiles and invitation flight

## What will change
- Replace the full-screen paper-plane takeover with a small floating animation card.
- Show the sender and invited person as round profile pictures, with the plane flying along a short dashed path between them.
- Start the animation only after the invitation is successfully sent; show initials when a profile picture is unavailable.
- Add a small overlapping profile pair to combined tasks in mobile month details and tablet/laptop month, week, and day calendars.

## Technical details
- Include avatar details in invite search results and pass both profiles into the animation event.
- Add a secure task-participant lookup that returns only the creator and accepted invitees for tasks the signed-in user can view.
- Enrich calendar task data with participant profiles and reuse one compact avatar-stack component across calendar layouts.
- Keep ordinary tasks and existing calendar interactions unchanged.
- Verify type safety, build status, and the signed-out preview; authenticated visual verification may require an active backend session.
