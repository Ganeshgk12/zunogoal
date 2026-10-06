# Project Architecture Decisions

- Note colors use a fixed semantic palette stored by key, keeping saved notes theme-aware across light and dark modes.
- Shared tasks stay owned by the creator; invitees gain read access via accepted task_invites and complete them only through a server function, so only owners can edit or delete.
- Calendar participant profiles come from a security-definer function scoped to tasks visible to the signed-in user, preventing unrelated profile exposure.
- Invitation flights launch from the save handler before network requests and render through a body portal, keeping feedback immediate and viewport-centered.
