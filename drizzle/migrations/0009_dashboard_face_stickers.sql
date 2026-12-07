CREATE TABLE public.dashboard_stickers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 image_path text NOT NULL CHECK (image_path LIKE user_id::text || '/%'),
 x double precision NOT NULL DEFAULT 0.5 CHECK (x BETWEEN 0 AND 1),
 y double precision NOT NULL DEFAULT 0.2 CHECK (y BETWEEN 0 AND 1),
 size integer NOT NULL DEFAULT 120 CHECK (size BETWEEN 64 AND 240),
 rotation integer NOT NULL DEFAULT 0 CHECK (rotation BETWEEN -45 AND 45),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dashboard_stickers TO authenticated;
GRANT ALL ON public.dashboard_stickers TO service_role;
ALTER TABLE public.dashboard_stickers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own dashboard stickers" ON public.dashboard_stickers FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Read own face stickers" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'face-stickers' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Upload own face stickers" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'face-stickers' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Delete own face stickers" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'face-stickers' AND (storage.foldername(name))[1] = auth.uid()::text);