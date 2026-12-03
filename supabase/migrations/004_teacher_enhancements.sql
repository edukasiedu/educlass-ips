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
