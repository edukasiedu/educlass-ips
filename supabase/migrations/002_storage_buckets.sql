-- ============================================================================
-- EDUCLASS IPS — Storage Buckets & Policies
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('avatars', 'avatars', true),
  ('material-images', 'material-images', true),
  ('quiz-images', 'quiz-images', true),
  ('badge-icons', 'badge-icons', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can read media"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id IN ('avatars', 'material-images', 'quiz-images', 'badge-icons'));

CREATE POLICY "Teachers can upload material and quiz images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id IN ('material-images', 'quiz-images')
  AND public.is_teacher()
);

CREATE POLICY "Users can upload own avatar"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'avatars');
