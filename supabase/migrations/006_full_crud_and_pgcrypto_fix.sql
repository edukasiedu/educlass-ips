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
