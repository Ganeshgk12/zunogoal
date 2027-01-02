-- Applied to the Neon database on 2027-01-02.
--
-- Friend search matched public.users.email, which its owner can edit, so someone could enter another
-- person's address and receive invitations meant for them. This version matches the sign-in address.
-- CREATE OR REPLACE keeps the existing grants. To undo, run the original from 02_schema.sql.
CREATE OR REPLACE FUNCTION public.search_app_users(q text)
RETURNS TABLE (id uuid, username text, avatar text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT u.id, u.username, u.avatar FROM public.users u
  LEFT JOIN neon_auth."user" a ON a.id = u.id
  WHERE auth.uid() IS NOT NULL AND length(trim(q)) >= 2 AND u.id <> auth.uid()
    AND (u.username ILIKE replace(replace(trim(q), '%', ''), '_', '\_') || '%'
         OR lower(a.email) = lower(trim(q)))
  ORDER BY u.username LIMIT 8;
$$;
