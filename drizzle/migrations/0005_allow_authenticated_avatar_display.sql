CREATE POLICY "Authenticated users can view profile avatars"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'avatars');