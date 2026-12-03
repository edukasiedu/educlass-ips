-- ============================================================================
-- EDUCLASS IPS — Initial Database Schema, RLS Policies & Secure RPC Functions
-- Target: Supabase PostgreSQL (Free Tier Compatible)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('teacher', 'student')),
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CLASSES
CREATE TABLE IF NOT EXISTS public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  class_name TEXT NOT NULL,
  grade_level SMALLINT NOT NULL CHECK (grade_level IN (1, 2, 3)),
  academic_year TEXT NOT NULL DEFAULT '2026/2027',
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CLASS_JOIN_CODES (Hanya menyimpan hash kode kelas)
CREATE TABLE IF NOT EXISTS public.class_join_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. CLASS_MEMBERS
CREATE TABLE IF NOT EXISTS public.class_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
  UNIQUE (class_id, student_id)
);

-- 5. SUBJECTS
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 6. LEARNING_MATERIALS
CREATE TABLE IF NOT EXISTS public.learning_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT 'Umum',
  objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary TEXT,
  cover_image TEXT,
  video_url TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. MATERIAL_PROGRESS
CREATE TABLE IF NOT EXISTS public.material_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES public.learning_materials(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, material_id)
);

-- 8. QUIZZES
CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  material_id UUID REFERENCES public.learning_materials(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 15 CHECK (duration_minutes > 0),
  passing_score NUMERIC(5,2) NOT NULL DEFAULT 70,
  max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts > 0),
  shuffle_questions BOOLEAN NOT NULL DEFAULT FALSE,
  shuffle_options BOOLEAN NOT NULL DEFAULT FALSE,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. QUIZ_QUESTIONS
CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice' CHECK (question_type IN ('multiple_choice', 'true_false', 'short_answer')),
  image_url TEXT,
  points NUMERIC(5,2) NOT NULL DEFAULT 10,
  order_number INTEGER NOT NULL DEFAULT 1,
  correct_answer JSONB
);

-- 10. QUIZ_OPTIONS
CREATE TABLE IF NOT EXISTS public.quiz_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  option_image TEXT,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  order_number INTEGER NOT NULL DEFAULT 1
);

-- 11. QUIZ_ATTEMPTS
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  score NUMERIC(5,2),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'graded', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. QUIZ_ANSWERS
CREATE TABLE IF NOT EXISTS public.quiz_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.quiz_questions(id) ON DELETE RESTRICT,
  answer JSONB,
  is_correct BOOLEAN,
  earned_points NUMERIC(5,2) DEFAULT 0,
  graded_at TIMESTAMPTZ,
  UNIQUE (attempt_id, question_id)
);

-- 13. ANNOUNCEMENTS
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived'))
);

-- 14. STUDENT_POINTS
CREATE TABLE IF NOT EXISTS public.student_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  points INTEGER NOT NULL CHECK (points >= 0),
  source_type TEXT NOT NULL,
  source_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, source_type, source_id)
);

-- 15. BADGE_DEFINITIONS
CREATE TABLE IF NOT EXISTS public.badge_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  badge_name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  icon_url TEXT,
  criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 16. STUDENT_BADGES
CREATE TABLE IF NOT EXISTS public.student_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES public.badge_definitions(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, badge_id)
);

-- ============================================================================
-- TRIGGER: Otomatis membuat profil dengan role 'student' saat user mendaftar
-- Role guru harus diprovision secara manual lewat SQL Editor Supabase
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'student'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- HELPER FUNCTIONS FOR RLS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'teacher' AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_class_teacher(p_class_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.classes
    WHERE id = p_class_id AND teacher_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_class_student(p_class_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.class_members
    WHERE class_id = p_class_id AND student_id = auth.uid() AND status = 'active'
  );
$$;

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_join_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badge_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_badges ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
CREATE POLICY "profiles_select_self_or_teacher" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR (
      public.is_teacher() AND EXISTS (
        SELECT 1 FROM public.class_members cm
        JOIN public.classes c ON c.id = cm.class_id
        WHERE cm.student_id = profiles.id AND c.teacher_id = auth.uid()
      )
    )
  );

CREATE POLICY "profiles_update_self" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));

-- CLASSES POLICIES
CREATE POLICY "classes_teacher_all" ON public.classes
  FOR ALL TO authenticated
  USING (teacher_id = auth.uid() AND public.is_teacher())
  WITH CHECK (teacher_id = auth.uid() AND public.is_teacher());

CREATE POLICY "classes_student_select" ON public.classes
  FOR SELECT TO authenticated
  USING (public.is_class_student(id) AND status = 'active');

-- CLASS_JOIN_CODES POLICIES (Hanya guru pemilik kelas)
CREATE POLICY "join_codes_teacher_all" ON public.class_join_codes
  FOR ALL TO authenticated
  USING (public.is_class_teacher(class_id))
  WITH CHECK (public.is_class_teacher(class_id));

-- CLASS_MEMBERS POLICIES
CREATE POLICY "class_members_teacher_all" ON public.class_members
  FOR ALL TO authenticated
  USING (public.is_class_teacher(class_id))
  WITH CHECK (public.is_class_teacher(class_id));

CREATE POLICY "class_members_student_select" ON public.class_members
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

-- SUBJECTS POLICIES
CREATE POLICY "subjects_read_all" ON public.subjects
  FOR SELECT TO authenticated
  USING (is_active = TRUE);

-- LEARNING_MATERIALS POLICIES
CREATE POLICY "materials_teacher_all" ON public.learning_materials
  FOR ALL TO authenticated
  USING (public.is_class_teacher(class_id))
  WITH CHECK (public.is_class_teacher(class_id));

CREATE POLICY "materials_student_select" ON public.learning_materials
  FOR SELECT TO authenticated
  USING (status = 'published' AND public.is_class_student(class_id));

-- MATERIAL_PROGRESS POLICIES
CREATE POLICY "progress_student_own" ON public.material_progress
  FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "progress_teacher_read" ON public.material_progress
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.learning_materials lm
      JOIN public.classes c ON c.id = lm.class_id
      WHERE lm.id = material_progress.material_id AND c.teacher_id = auth.uid()
    )
  );

-- QUIZZES POLICIES
CREATE POLICY "quizzes_teacher_all" ON public.quizzes
  FOR ALL TO authenticated
  USING (public.is_class_teacher(class_id))
  WITH CHECK (public.is_class_teacher(class_id));

CREATE POLICY "quizzes_student_select" ON public.quizzes
  FOR SELECT TO authenticated
  USING (status = 'published' AND public.is_class_student(class_id));

-- QUIZ_QUESTIONS & OPTIONS POLICIES (Hanya guru! Siswa mengakses lewat RPC tanpa kunci jawaban)
CREATE POLICY "questions_teacher_all" ON public.quiz_questions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quizzes q
      JOIN public.classes c ON c.id = q.class_id
      WHERE q.id = quiz_questions.quiz_id AND c.teacher_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quizzes q
      JOIN public.classes c ON c.id = q.class_id
      WHERE q.id = quiz_questions.quiz_id AND c.teacher_id = auth.uid()
    )
  );

CREATE POLICY "options_teacher_all" ON public.quiz_options
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quiz_questions qq
      JOIN public.quizzes q ON q.id = qq.quiz_id
      JOIN public.classes c ON c.id = q.class_id
      WHERE qq.id = quiz_options.question_id AND c.teacher_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quiz_questions qq
      JOIN public.quizzes q ON q.id = qq.quiz_id
      JOIN public.classes c ON c.id = q.class_id
      WHERE qq.id = quiz_options.question_id AND c.teacher_id = auth.uid()
    )
  );

-- QUIZ_ATTEMPTS POLICIES
CREATE POLICY "attempts_student_select" ON public.quiz_attempts
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "attempts_teacher_select" ON public.quiz_attempts
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quizzes q
      JOIN public.classes c ON c.id = q.class_id
      WHERE q.id = quiz_attempts.quiz_id AND c.teacher_id = auth.uid()
    )
  );

-- QUIZ_ANSWERS POLICIES
CREATE POLICY "answers_student_select" ON public.quiz_answers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quiz_attempts qa
      WHERE qa.id = quiz_answers.attempt_id AND qa.student_id = auth.uid()
    )
  );

CREATE POLICY "answers_teacher_select" ON public.quiz_answers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quiz_attempts qa
      JOIN public.quizzes q ON q.id = qa.quiz_id
      JOIN public.classes c ON c.id = q.class_id
      WHERE qa.id = quiz_answers.attempt_id AND c.teacher_id = auth.uid()
    )
  );

-- ANNOUNCEMENTS POLICIES
CREATE POLICY "announcements_teacher_all" ON public.announcements
  FOR ALL TO authenticated
  USING (public.is_class_teacher(class_id))
  WITH CHECK (public.is_class_teacher(class_id));

CREATE POLICY "announcements_student_select" ON public.announcements
  FOR SELECT TO authenticated
  USING (status = 'published' AND public.is_class_student(class_id));

-- GAMIFICATION POLICIES
CREATE POLICY "points_student_select" ON public.student_points
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "points_teacher_select" ON public.student_points
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.class_members cm
      JOIN public.classes c ON c.id = cm.class_id
      WHERE cm.student_id = student_points.student_id AND c.teacher_id = auth.uid()
    )
  );

CREATE POLICY "badges_read_all" ON public.badge_definitions
  FOR SELECT TO authenticated
  USING (is_active = TRUE);

CREATE POLICY "student_badges_select" ON public.student_badges
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.class_members cm
      JOIN public.classes c ON c.id = cm.class_id
      WHERE cm.student_id = student_badges.student_id AND c.teacher_id = auth.uid()
    )
  );

-- ============================================================================
-- SECURE BACKEND RPC FUNCTIONS
-- ============================================================================

-- 1. Generate / Regenerate Class Join Code (Guru)
CREATE OR REPLACE FUNCTION public.create_class_join_code(
  p_class_id UUID,
  p_plain_code TEXT,
  p_expires_days INTEGER DEFAULT 30
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_class_teacher(p_class_id) THEN
    RAISE EXCEPTION 'Akses ditolak: Anda bukan guru pemilik kelas ini.';
  END IF;

  -- Nonaktifkan kode lama
  UPDATE public.class_join_codes
  SET is_active = FALSE
  WHERE class_id = p_class_id AND is_active = TRUE;

  -- Simpan hash SHA-256 dari kode baru
  INSERT INTO public.class_join_codes (class_id, code_hash, is_active, expires_at)
  VALUES (
    p_class_id,
    encode(digest(UPPER(TRIM(p_plain_code)), 'sha256'), 'hex'),
    TRUE,
    NOW() + (p_expires_days || ' days')::INTERVAL
  );
END;
$$;

-- 2. Join Class With Code (Siswa)
CREATE OR REPLACE FUNCTION public.join_class_with_code(p_plain_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code_hash TEXT;
  v_class_id UUID;
  v_class_name TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Anda harus login terlebih dahulu.';
  END IF;

  v_code_hash := encode(digest(UPPER(TRIM(p_plain_code)), 'sha256'), 'hex');

  SELECT cjc.class_id, c.class_name
  INTO v_class_id, v_class_name
  FROM public.class_join_codes cjc
  JOIN public.classes c ON c.id = cjc.class_id
  WHERE cjc.code_hash = v_code_hash
    AND cjc.is_active = TRUE
    AND c.status = 'active'
    AND (cjc.expires_at IS NULL OR cjc.expires_at > NOW())
  LIMIT 1;

  IF v_class_id IS NULL THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Kode kelas tidak valid, kedaluwarsa, atau kelas tidak aktif.');
  END IF;

  -- Untuk versi awal: satu siswa hanya memiliki satu kelas aktif
  UPDATE public.class_members
  SET status = 'removed'
  WHERE student_id = auth.uid() AND class_id <> v_class_id AND status = 'active';

  INSERT INTO public.class_members (class_id, student_id, status)
  VALUES (v_class_id, auth.uid(), 'active')
  ON CONFLICT (class_id, student_id)
  DO UPDATE SET status = 'active', joined_at = NOW();

  RETURN jsonb_build_object('success', TRUE, 'class_id', v_class_id, 'class_name', v_class_name);
END;
$$;

-- 3. Complete Material & Award Points/Badges (Siswa)
CREATE OR REPLACE FUNCTION public.complete_material(p_material_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_class_id UUID;
  v_topic TEXT;
  v_completed_count INTEGER;
  v_topic_total INTEGER;
  v_topic_done INTEGER;
  v_badge_id UUID;
BEGIN
  SELECT class_id, topic INTO v_class_id, v_topic
  FROM public.learning_materials
  WHERE id = p_material_id AND status = 'published';

  IF v_class_id IS NULL OR NOT public.is_class_student(v_class_id) THEN
    RAISE EXCEPTION 'Materi tidak tersedia untuk kelas Anda.';
  END IF;

  INSERT INTO public.material_progress (student_id, material_id, status, completed_at, updated_at)
  VALUES (auth.uid(), p_material_id, 'completed', NOW(), NOW())
  ON CONFLICT (student_id, material_id)
  DO UPDATE SET status = 'completed', completed_at = COALESCE(material_progress.completed_at, NOW()), updated_at = NOW();

  -- Poin menyelesaikan materi (10 poin, idempoten)
  INSERT INTO public.student_points (student_id, points, source_type, source_id)
  VALUES (auth.uid(), 10, 'material_completed', p_material_id)
  ON CONFLICT (student_id, source_type, source_id) DO NOTHING;

  -- Cek apakah seluruh materi dalam topik/bab selesai (+30 poin)
  SELECT COUNT(*) INTO v_topic_total
  FROM public.learning_materials
  WHERE class_id = v_class_id AND topic = v_topic AND status = 'published';

  SELECT COUNT(*) INTO v_topic_done
  FROM public.material_progress mp
  JOIN public.learning_materials lm ON lm.id = mp.material_id
  WHERE mp.student_id = auth.uid() AND lm.class_id = v_class_id AND lm.topic = v_topic AND lm.status = 'published' AND mp.status = 'completed';

  IF v_topic_total > 0 AND v_topic_total = v_topic_done THEN
    INSERT INTO public.student_points (student_id, points, source_type, source_id)
    VALUES (auth.uid(), 30, 'topic_completed_' || md5(v_topic), p_material_id)
    ON CONFLICT (student_id, source_type, source_id) DO NOTHING;
  END IF;

  -- Cek Badge 'Penjelajah Cilik' (1 materi) & 'Rajin Membaca' (3 materi)
  SELECT COUNT(*) INTO v_completed_count
  FROM public.material_progress
  WHERE student_id = auth.uid() AND status = 'completed';

  IF v_completed_count >= 1 THEN
    SELECT id INTO v_badge_id FROM public.badge_definitions WHERE badge_name = 'Penjelajah Cilik' LIMIT 1;
    IF v_badge_id IS NOT NULL THEN
      INSERT INTO public.student_badges (student_id, badge_id) VALUES (auth.uid(), v_badge_id) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  IF v_completed_count >= 3 THEN
    SELECT id INTO v_badge_id FROM public.badge_definitions WHERE badge_name = 'Rajin Membaca' LIMIT 1;
    IF v_badge_id IS NOT NULL THEN
      INSERT INTO public.student_badges (student_id, badge_id) VALUES (auth.uid(), v_badge_id) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN jsonb_build_object('success', TRUE, 'completed_count', v_completed_count);
END;
$$;

-- 4. Get Quiz Questions for Student (Tanpa Kunci Jawaban)
CREATE OR REPLACE FUNCTION public.get_quiz_questions_for_student(p_quiz_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_class_id UUID;
  v_result JSONB;
BEGIN
  SELECT class_id INTO v_class_id
  FROM public.quizzes
  WHERE id = p_quiz_id AND status = 'published';

  IF v_class_id IS NULL OR NOT public.is_class_student(v_class_id) THEN
    RAISE EXCEPTION 'Kuis tidak ditemukan atau Anda tidak memiliki akses.';
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', qq.id,
      'question_text', qq.question_text,
      'question_type', qq.question_type,
      'image_url', qq.image_url,
      'points', qq.points,
      'order_number', qq.order_number,
      'options', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', qo.id,
            'option_text', qo.option_text,
            'option_image', qo.option_image,
            'order_number', qo.order_number
          ) ORDER BY qo.order_number
        )
        FROM public.quiz_options qo
        WHERE qo.question_id = qq.id
      ), '[]'::jsonb)
    ) ORDER BY qq.order_number
  ), '[]'::jsonb)
  INTO v_result
  FROM public.quiz_questions qq
  WHERE qq.quiz_id = p_quiz_id;

  RETURN v_result;
END;
$$;

-- 5. Start Quiz Attempt
CREATE OR REPLACE FUNCTION public.start_quiz_attempt(p_quiz_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quiz RECORD;
  v_attempts_count INTEGER;
  v_attempt_id UUID;
BEGIN
  SELECT * INTO v_quiz FROM public.quizzes WHERE id = p_quiz_id AND status = 'published';
  IF v_quiz.id IS NULL OR NOT public.is_class_student(v_quiz.class_id) THEN
    RAISE EXCEPTION 'Kuis tidak tersedia untuk Anda.';
  END IF;

  IF v_quiz.starts_at IS NOT NULL AND NOW() < v_quiz.starts_at THEN
    RAISE EXCEPTION 'Kuis belum dimulai.';
  END IF;

  IF v_quiz.ends_at IS NOT NULL AND NOW() > v_quiz.ends_at THEN
    RAISE EXCEPTION 'Waktu kuis sudah berakhir.';
  END IF;

  SELECT COUNT(*) INTO v_attempts_count
  FROM public.quiz_attempts
  WHERE quiz_id = p_quiz_id AND student_id = auth.uid();

  IF v_attempts_count >= v_quiz.max_attempts THEN
    RAISE EXCEPTION 'Batas percobaan kuis sudah habis.';
  END IF;

  INSERT INTO public.quiz_attempts (quiz_id, student_id, attempt_number, status)
  VALUES (p_quiz_id, auth.uid(), v_attempts_count + 1, 'in_progress')
  RETURNING id INTO v_attempt_id;

  RETURN v_attempt_id;
END;
$$;

-- 6. Submit Quiz Attempt & Auto-Grade
CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(
  p_attempt_id UUID,
  p_answers JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt RECORD;
  v_question RECORD;
  v_selected_option_id UUID;
  v_is_correct BOOLEAN;
  v_total_questions INTEGER := 0;
  v_correct_count INTEGER := 0;
  v_score NUMERIC(5,2) := 0;
  v_badge_id UUID;
BEGIN
  SELECT * INTO v_attempt
  FROM public.quiz_attempts
  WHERE id = p_attempt_id AND student_id = auth.uid();

  IF v_attempt.id IS NULL THEN
    RAISE EXCEPTION 'Percobaan kuis tidak ditemukan.';
  END IF;

  IF v_attempt.status <> 'in_progress' THEN
    RAISE EXCEPTION 'Kuis sudah pernah dikirim dan tidak dapat diubah.';
  END IF;

  FOR v_question IN
    SELECT * FROM public.quiz_questions WHERE quiz_id = v_attempt.quiz_id
  LOOP
    v_total_questions := v_total_questions + 1;
    v_is_correct := FALSE;
    v_selected_option_id := NULLIF(p_answers->>(v_question.id::TEXT), '')::UUID;

    IF v_selected_option_id IS NOT NULL THEN
      SELECT COALESCE(is_correct, FALSE) INTO v_is_correct
      FROM public.quiz_options
      WHERE id = v_selected_option_id AND question_id = v_question.id;
    END IF;

    IF v_is_correct THEN
      v_correct_count := v_correct_count + 1;
    END IF;

    INSERT INTO public.quiz_answers (attempt_id, question_id, answer, is_correct, earned_points, graded_at)
    VALUES (
      p_attempt_id,
      v_question.id,
      jsonb_build_object('option_id', v_selected_option_id),
      v_is_correct,
      CASE WHEN v_is_correct THEN v_question.points ELSE 0 END,
      NOW()
    )
    ON CONFLICT (attempt_id, question_id) DO NOTHING;
  END LOOP;

  IF v_total_questions > 0 THEN
    v_score := ROUND((v_correct_count::NUMERIC / v_total_questions::NUMERIC) * 100, 2);
  END IF;

  UPDATE public.quiz_attempts
  SET submitted_at = NOW(), score = v_score, status = 'graded'
  WHERE id = p_attempt_id;

  -- Poin menyelesaikan kuis (10 poin)
  INSERT INTO public.student_points (student_id, points, source_type, source_id)
  VALUES (auth.uid(), 10, 'quiz_completed', v_attempt.quiz_id)
  ON CONFLICT (student_id, source_type, source_id) DO NOTHING;

  -- Bonus poin jika nilai >= 80 (+20 poin)
  IF v_score >= 80 THEN
    INSERT INTO public.student_points (student_id, points, source_type, source_id)
    VALUES (auth.uid(), 20, 'quiz_high_score', v_attempt.quiz_id)
    ON CONFLICT (student_id, source_type, source_id) DO NOTHING;

    SELECT id INTO v_badge_id FROM public.badge_definitions WHERE badge_name = 'Pintar Menjawab' LIMIT 1;
    IF v_badge_id IS NOT NULL THEN
      INSERT INTO public.student_badges (student_id, badge_id) VALUES (auth.uid(), v_badge_id) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'attempt_id', p_attempt_id,
    'score', v_score,
    'correct_count', v_correct_count,
    'total_questions', v_total_questions
  );
END;
$$;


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


-- ============================================================================
-- EDUCLASS IPS — Dukungan Register & Login Menggunakan NIP (Guru) / NISN (Siswa)
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS nip TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS nisn TEXT UNIQUE;

-- Perbarui trigger agar menyimpan role, nip, dan nisn saat pendaftaran
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  v_role := CASE
    WHEN NEW.raw_user_meta_data->>'role' = 'teacher' THEN 'teacher'
    ELSE 'student'
  END;

  INSERT INTO public.profiles (id, full_name, email, role, nip, nisn)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    v_role,
    NULLIF(TRIM(NEW.raw_user_meta_data->>'nip'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'nisn'), '')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    nip = COALESCE(EXCLUDED.nip, profiles.nip),
    nisn = COALESCE(EXCLUDED.nisn, profiles.nisn);

  RETURN NEW;
END;
$$;

-- Fungsi aman untuk mencari email login berdasarkan NIP (guru) atau NISN (siswa)
CREATE OR REPLACE FUNCTION public.get_login_email_by_identifier(
  p_role TEXT,
  p_identifier TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
BEGIN
  IF p_role = 'teacher' THEN
    SELECT email INTO v_email
    FROM public.profiles
    WHERE role = 'teacher' AND nip = TRIM(p_identifier) AND is_active = TRUE
    LIMIT 1;
  ELSE
    SELECT email INTO v_email
    FROM public.profiles
    WHERE role = 'student' AND nisn = TRIM(p_identifier) AND is_active = TRUE
    LIMIT 1;
  END IF;

  RETURN v_email;
END;
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_login_email_by_identifier(TEXT, TEXT) TO anon, authenticated;


-- ============================================================================
-- EDUCLASS IPS — Bab, Subbab, Materi PDF, Kuis 3 Tipe + Gambar + KKM 75
-- ============================================================================

-- 1. Tabel Bab (Chapters)
CREATE TABLE IF NOT EXISTS public.chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  order_number INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Subbab (Subchapters)
CREATE TABLE IF NOT EXISTS public.subchapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id UUID NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  order_number INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subchapters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "chapters_teacher_all" ON public.chapters
  FOR ALL TO authenticated
  USING (public.is_class_teacher(class_id))
  WITH CHECK (public.is_class_teacher(class_id));

CREATE POLICY "chapters_student_select" ON public.chapters
  FOR SELECT TO authenticated
  USING (public.is_class_student(class_id));

CREATE POLICY "subchapters_teacher_all" ON public.subchapters
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chapters ch
      WHERE ch.id = subchapters.chapter_id AND public.is_class_teacher(ch.class_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.chapters ch
      WHERE ch.id = subchapters.chapter_id AND public.is_class_teacher(ch.class_id)
    )
  );

CREATE POLICY "subchapters_student_select" ON public.subchapters
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chapters ch
      WHERE ch.id = subchapters.chapter_id AND public.is_class_student(ch.class_id)
    )
  );

-- 3. Tambah kolom relasi Bab, Subbab, dan PDF ke learning_materials & quizzes
ALTER TABLE public.learning_materials
  ADD COLUMN IF NOT EXISTS chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subchapter_id UUID REFERENCES public.subchapters(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS pdf_url TEXT;

ALTER TABLE public.quizzes
  ADD COLUMN IF NOT EXISTS chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subchapter_id UUID REFERENCES public.subchapters(id) ON DELETE SET NULL;

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'info';

-- 4. Bucket Storage untuk PDF Materi
INSERT INTO storage.buckets (id, name, public)
VALUES ('material-pdfs', 'material-pdfs', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Authenticated read material-pdfs' AND tablename = 'objects'
  ) THEN
    CREATE POLICY "Authenticated read material-pdfs"
    ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'material-pdfs');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Teachers upload material-pdfs' AND tablename = 'objects'
  ) THEN
    CREATE POLICY "Teachers upload material-pdfs"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'material-pdfs' AND public.is_teacher());
  END IF;
END $$;

-- 5. Perbarui get_quiz_questions_for_student agar menyertakan option_image
CREATE OR REPLACE FUNCTION public.get_quiz_questions_for_student(p_quiz_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_class_id UUID;
  v_result JSONB;
BEGIN
  SELECT class_id INTO v_class_id
  FROM public.quizzes
  WHERE id = p_quiz_id AND status = 'published';

  IF v_class_id IS NULL OR NOT public.is_class_student(v_class_id) THEN
    RAISE EXCEPTION 'Kuis tidak ditemukan atau Anda tidak memiliki akses.';
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', qq.id,
      'question_text', qq.question_text,
      'question_type', qq.question_type,
      'image_url', qq.image_url,
      'points', qq.points,
      'order_number', qq.order_number,
      'options', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', qo.id,
            'option_text', qo.option_text,
            'option_image', qo.option_image,
            'order_number', qo.order_number
          ) ORDER BY qo.order_number
        )
        FROM public.quiz_options qo
        WHERE qo.question_id = qq.id
      ), '[]'::jsonb)
    ) ORDER BY qq.order_number
  ), '[]'::jsonb)
  INTO v_result
  FROM public.quiz_questions qq
  WHERE qq.quiz_id = p_quiz_id;

  RETURN v_result;
END;
$$;

-- 6. Perbarui submit_quiz_attempt: dukung bobot soal, uraian manual, dan KKM 75 pada remidi ke-3
CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(
  p_attempt_id UUID,
  p_answers JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt RECORD;
  v_question RECORD;
  v_selected_option_id UUID;
  v_essay_text TEXT;
  v_is_correct BOOLEAN;
  v_earned NUMERIC(5,2);
  v_total_points NUMERIC(8,2) := 0;
  v_earned_points NUMERIC(8,2) := 0;
  v_has_essay BOOLEAN := FALSE;
  v_score NUMERIC(5,2) := 0;
  v_final_status TEXT;
  v_badge_id UUID;
BEGIN
  SELECT * INTO v_attempt
  FROM public.quiz_attempts
  WHERE id = p_attempt_id AND student_id = auth.uid();

  IF v_attempt.id IS NULL THEN
    RAISE EXCEPTION 'Percobaan kuis tidak ditemukan.';
  END IF;

  IF v_attempt.status <> 'in_progress' THEN
    RAISE EXCEPTION 'Kuis sudah pernah dikirim dan tidak dapat diubah.';
  END IF;

  FOR v_question IN
    SELECT * FROM public.quiz_questions WHERE quiz_id = v_attempt.quiz_id
  LOOP
    v_total_points := v_total_points + COALESCE(v_question.points, 10);

    IF v_question.question_type = 'short_answer' THEN
      v_has_essay := TRUE;
      v_essay_text := COALESCE(p_answers->>(v_question.id::TEXT), '');
      INSERT INTO public.quiz_answers (attempt_id, question_id, answer, is_correct, earned_points)
      VALUES (
        p_attempt_id,
        v_question.id,
        jsonb_build_object('text', v_essay_text),
        NULL,
        0
      )
      ON CONFLICT (attempt_id, question_id) DO NOTHING;
    ELSE
      v_is_correct := FALSE;
      BEGIN
        v_selected_option_id := NULLIF(p_answers->>(v_question.id::TEXT), '')::UUID;
      EXCEPTION WHEN OTHERS THEN
        v_selected_option_id := NULL;
      END;

      IF v_selected_option_id IS NOT NULL THEN
        SELECT COALESCE(is_correct, FALSE) INTO v_is_correct
        FROM public.quiz_options
        WHERE id = v_selected_option_id AND question_id = v_question.id;
      END IF;

      v_earned := CASE WHEN v_is_correct THEN COALESCE(v_question.points, 10) ELSE 0 END;
      v_earned_points := v_earned_points + v_earned;

      INSERT INTO public.quiz_answers (attempt_id, question_id, answer, is_correct, earned_points, graded_at)
      VALUES (
        p_attempt_id,
        v_question.id,
        jsonb_build_object('option_id', v_selected_option_id),
        v_is_correct,
        v_earned,
        NOW()
      )
      ON CONFLICT (attempt_id, question_id) DO NOTHING;
    END IF;
  END LOOP;

  IF v_total_points > 0 THEN
    v_score := ROUND((v_earned_points / v_total_points) * 100, 2);
  END IF;

  IF v_has_essay THEN
    v_final_status := 'submitted';
  ELSE
    v_final_status := 'graded';
    -- Aturan remidi: jika percobaan ke-3 (>=3) dan nilai masih < 75, otomatis set ke 75
    IF v_attempt.attempt_number >= 3 AND v_score < 75 THEN
      v_score := 75;
    END IF;
  END IF;

  UPDATE public.quiz_attempts
  SET submitted_at = NOW(), score = v_score, status = v_final_status
  WHERE id = p_attempt_id;

  -- Poin menyelesaikan kuis (10 poin)
  INSERT INTO public.student_points (student_id, points, source_type, source_id)
  VALUES (auth.uid(), 10, 'quiz_completed', v_attempt.quiz_id)
  ON CONFLICT (student_id, source_type, source_id) DO NOTHING;

  IF v_final_status = 'graded' AND v_score >= 80 THEN
    INSERT INTO public.student_points (student_id, points, source_type, source_id)
    VALUES (auth.uid(), 20, 'quiz_high_score', v_attempt.quiz_id)
    ON CONFLICT (student_id, source_type, source_id) DO NOTHING;

    SELECT id INTO v_badge_id FROM public.badge_definitions WHERE badge_name = 'Pintar Menjawab' LIMIT 1;
    IF v_badge_id IS NOT NULL THEN
      INSERT INTO public.student_badges (student_id, badge_id) VALUES (auth.uid(), v_badge_id) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'attempt_id', p_attempt_id,
    'score', v_score,
    'status', v_final_status,
    'has_essay', v_has_essay
  );
END;
$$;

-- 7. Fungsi Penilaian Uraian Manual oleh Guru + Aturan KKM 75
CREATE OR REPLACE FUNCTION public.grade_essay_answers(
  p_attempt_id UUID,
  p_scores JSONB
)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt RECORD;
  v_class_id UUID;
  v_q RECORD;
  v_total_points NUMERIC(8,2) := 0;
  v_earned_points NUMERIC(8,2) := 0;
  v_new_score NUMERIC(5,2) := 0;
  v_pts NUMERIC(5,2);
BEGIN
  SELECT qa.*, q.class_id INTO v_attempt
  FROM public.quiz_attempts qa
  JOIN public.quizzes q ON q.id = qa.quiz_id
  WHERE qa.id = p_attempt_id;

  IF v_attempt.id IS NULL OR NOT public.is_class_teacher(v_attempt.class_id) THEN
    RAISE EXCEPTION 'Akses ditolak.';
  END IF;

  FOR v_q IN SELECT * FROM public.quiz_questions WHERE quiz_id = v_attempt.quiz_id LOOP
    IF v_q.question_type = 'short_answer' AND (p_scores ? (v_q.id::TEXT)) THEN
      v_pts := LEAST(COALESCE((p_scores->>(v_q.id::TEXT))::NUMERIC, 0), v_q.points);
      UPDATE public.quiz_answers
      SET earned_points = v_pts, is_correct = (v_pts >= (v_q.points * 0.75)), graded_at = NOW()
      WHERE attempt_id = p_attempt_id AND question_id = v_q.id;
    END IF;
    v_total_points := v_total_points + COALESCE(v_q.points, 10);
  END LOOP;

  SELECT COALESCE(SUM(earned_points), 0) INTO v_earned_points
  FROM public.quiz_answers
  WHERE attempt_id = p_attempt_id;

  IF v_total_points > 0 THEN
    v_new_score := ROUND((v_earned_points / v_total_points) * 100, 2);
  END IF;

  -- Jika remidi ke-3 dan nilai masih di bawah KKM 75, otomatis set ke 75
  IF v_attempt.attempt_number >= 3 AND v_new_score < 75 THEN
    v_new_score := 75;
  END IF;

  UPDATE public.quiz_attempts
  SET score = v_new_score, status = 'graded'
  WHERE id = p_attempt_id;

  RETURN v_new_score;
END;
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;


-- ============================================================================
-- EDUCLASS IPS — Tampilkan Kode Kelas Langsung di Tabel Classes
-- ============================================================================

ALTER TABLE public.classes
  ADD COLUMN IF NOT EXISTS join_code TEXT;

CREATE OR REPLACE FUNCTION public.create_class_join_code(
  p_class_id UUID,
  p_plain_code TEXT,
  p_expires_days INTEGER DEFAULT 90
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_code TEXT;
BEGIN
  IF NOT public.is_class_teacher(p_class_id) THEN
    RAISE EXCEPTION 'Akses ditolak: Anda bukan guru pemilik kelas ini.';
  END IF;

  v_clean_code := UPPER(TRIM(p_plain_code));

  UPDATE public.class_join_codes
  SET is_active = FALSE
  WHERE class_id = p_class_id AND is_active = TRUE;

  INSERT INTO public.class_join_codes (class_id, code_hash, is_active, expires_at)
  VALUES (
    p_class_id,
    encode(digest(v_clean_code, 'sha256'), 'hex'),
    TRUE,
    NOW() + (p_expires_days || ' days')::INTERVAL
  );

  UPDATE public.classes
  SET join_code = v_clean_code
  WHERE id = p_class_id;
END;
$$;


-- ============================================================================
-- EDUCLASS IPS — Fix pgcrypto (extensions schema) & Cascade Hard Delete
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA extensions;

-- Perbaiki create_class_join_code agar menemukan digest() di schema extensions
CREATE OR REPLACE FUNCTION public.create_class_join_code(
  p_class_id UUID,
  p_plain_code TEXT,
  p_expires_days INTEGER DEFAULT 90
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_clean_code TEXT;
BEGIN
  IF NOT public.is_class_teacher(p_class_id) THEN
    RAISE EXCEPTION 'Akses ditolak: Anda bukan guru pemilik kelas ini.';
  END IF;

  v_clean_code := UPPER(TRIM(p_plain_code));

  UPDATE public.class_join_codes
  SET is_active = FALSE
  WHERE class_id = p_class_id AND is_active = TRUE;

  INSERT INTO public.class_join_codes (class_id, code_hash, is_active, expires_at)
  VALUES (
    p_class_id,
    encode(digest(v_clean_code, 'sha256'), 'hex'),
    TRUE,
    NOW() + (p_expires_days || ' days')::INTERVAL
  );

  UPDATE public.classes
  SET join_code = v_clean_code
  WHERE id = p_class_id;
END;
$$;

-- Perbaiki join_class_with_code agar menemukan digest() di schema extensions
CREATE OR REPLACE FUNCTION public.join_class_with_code(p_plain_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_code_hash TEXT;
  v_class_id UUID;
  v_class_name TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Anda harus login terlebih dahulu.';
  END IF;

  v_code_hash := encode(digest(UPPER(TRIM(p_plain_code)), 'sha256'), 'hex');

  SELECT cjc.class_id, c.class_name
  INTO v_class_id, v_class_name
  FROM public.class_join_codes cjc
  JOIN public.classes c ON c.id = cjc.class_id
  WHERE cjc.code_hash = v_code_hash
    AND cjc.is_active = TRUE
    AND c.status = 'active'
    AND (cjc.expires_at IS NULL OR cjc.expires_at > NOW())
  LIMIT 1;

  IF v_class_id IS NULL THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Kode kelas tidak valid, kedaluwarsa, atau kelas tidak aktif.');
  END IF;

  UPDATE public.class_members
  SET status = 'removed'
  WHERE student_id = auth.uid() AND class_id <> v_class_id AND status = 'active';

  INSERT INTO public.class_members (class_id, student_id, status)
  VALUES (v_class_id, auth.uid(), 'active')
  ON CONFLICT (class_id, student_id)
  DO UPDATE SET status = 'active', joined_at = NOW();

  RETURN jsonb_build_object('success', TRUE, 'class_id', v_class_id, 'class_name', v_class_name);
END;
$$;

-- Ubah FK menjadi ON DELETE CASCADE agar guru bisa menghapus permanen Kelas, Materi, dan Kuis
ALTER TABLE public.class_members
  DROP CONSTRAINT IF EXISTS class_members_class_id_fkey,
  ADD CONSTRAINT class_members_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;

ALTER TABLE public.learning_materials
  DROP CONSTRAINT IF EXISTS learning_materials_class_id_fkey,
  ADD CONSTRAINT learning_materials_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;

ALTER TABLE public.quizzes
  DROP CONSTRAINT IF EXISTS quizzes_class_id_fkey,
  ADD CONSTRAINT quizzes_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;

ALTER TABLE public.quiz_attempts
  DROP CONSTRAINT IF EXISTS quiz_attempts_quiz_id_fkey,
  ADD CONSTRAINT quiz_attempts_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;

ALTER TABLE public.quiz_answers
  DROP CONSTRAINT IF EXISTS quiz_answers_question_id_fkey,
  ADD CONSTRAINT quiz_answers_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.quiz_questions(id) ON DELETE CASCADE;


-- ============================================================================
-- EDUCLASS IPS — Perbaikan Hitungan Percobaan Kuis (Hanya Hitung yang Selesai)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.start_quiz_attempt(p_quiz_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quiz RECORD;
  v_finished_count INTEGER;
  v_existing_in_progress UUID;
  v_attempt_id UUID;
BEGIN
  SELECT * INTO v_quiz FROM public.quizzes WHERE id = p_quiz_id AND status = 'published';
  IF v_quiz.id IS NULL OR NOT public.is_class_student(v_quiz.class_id) THEN
    RAISE EXCEPTION 'Kuis tidak tersedia untuk Anda.';
  END IF;

  IF v_quiz.starts_at IS NOT NULL AND NOW() < v_quiz.starts_at THEN
    RAISE EXCEPTION 'Kuis belum dimulai.';
  END IF;

  IF v_quiz.ends_at IS NOT NULL AND NOW() > v_quiz.ends_at THEN
    RAISE EXCEPTION 'Waktu kuis sudah berakhir.';
  END IF;

  -- Hanya hitung percobaan yang benar-benar sudah dikumpulkan/dinilai
  SELECT COUNT(*) INTO v_finished_count
  FROM public.quiz_attempts
  WHERE quiz_id = p_quiz_id
    AND student_id = auth.uid()
    AND status IN ('submitted', 'graded');

  IF v_finished_count >= v_quiz.max_attempts THEN
    RAISE EXCEPTION 'Batas percobaan kuis sudah habis.';
  END IF;

  -- Jika masih ada sesi in_progress (misal karena refresh/StrictMode), gunakan ulang
  SELECT id INTO v_existing_in_progress
  FROM public.quiz_attempts
  WHERE quiz_id = p_quiz_id
    AND student_id = auth.uid()
    AND status = 'in_progress'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_existing_in_progress IS NOT NULL THEN
    RETURN v_existing_in_progress;
  END IF;

  INSERT INTO public.quiz_attempts (quiz_id, student_id, attempt_number, status)
  VALUES (p_quiz_id, auth.uid(), v_finished_count + 1, 'in_progress')
  RETURNING id INTO v_attempt_id;

  RETURN v_attempt_id;
END;
$$;

-- Bersihkan attempt 'in_progress' yang menumpuk agar sisa percobaan siswa akurat
DELETE FROM public.quiz_attempts WHERE status = 'in_progress';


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
