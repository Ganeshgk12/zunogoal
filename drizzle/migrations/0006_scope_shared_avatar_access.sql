ALTER POLICY "Authenticated users can view profile avatars"
ON storage.objects
USING (
  bucket_id = 'avatars'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1
      FROM public.task_invites i
      WHERE i.status IN ('pending', 'accepted')
        AND (
          (i.inviter_id = auth.uid() AND i.invitee_id::text = (storage.foldername(name))[1])
          OR (i.invitee_id = auth.uid() AND i.inviter_id::text = (storage.foldername(name))[1])
        )
    )
  )
);