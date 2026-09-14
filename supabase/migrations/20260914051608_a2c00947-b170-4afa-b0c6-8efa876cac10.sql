CREATE POLICY "Users can read own reminder tones"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'reminder-tones' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload own reminder tones"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'reminder-tones' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update own reminder tones"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'reminder-tones' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own reminder tones"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'reminder-tones' AND auth.uid()::text = (storage.foldername(name))[1]);