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
