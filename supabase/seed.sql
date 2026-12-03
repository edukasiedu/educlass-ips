-- ============================================================================
-- EDUCLASS IPS — Initial Seed Data (Mata Pelajaran & Badge)
-- ============================================================================

INSERT INTO public.subjects (subject_name, description, is_active)
VALUES (
  'Ilmu Pengetahuan Sosial (IPS)',
  'Mata pelajaran IPS untuk siswa Sekolah Dasar kelas 1, 2, dan 3.',
  TRUE
)
ON CONFLICT (subject_name) DO NOTHING;

INSERT INTO public.badge_definitions (badge_name, description, criteria, is_active)
VALUES
  ('Penjelajah Cilik', 'Berhasil menyelesaikan materi IPS pertamamu!', '{"type": "materials_completed", "count": 1}'::jsonb, TRUE),
  ('Rajin Membaca', 'Berhasil menyelesaikan minimal 3 materi pembelajaran.', '{"type": "materials_completed", "count": 3}'::jsonb, TRUE),
  ('Pintar Menjawab', 'Mendapatkan nilai minimal 80 pada kuis IPS.', '{"type": "quiz_score", "min_score": 80}'::jsonb, TRUE),
  ('Sahabat Budaya', 'Aktif mempelajari materi keragaman budaya Indonesia.', '{"type": "topic", "keyword": "Budaya"}'::jsonb, TRUE),
  ('Peduli Lingkungan', 'Aktif mempelajari materi pelestarian lingkungan.', '{"type": "topic", "keyword": "Lingkungan"}'::jsonb, TRUE),
  ('Bintang Kelas', 'Konsisten menyelesaikan materi dan kuis dengan baik.', '{"type": "points", "min_points": 100}'::jsonb, TRUE)
ON CONFLICT (badge_name) DO NOTHING;
