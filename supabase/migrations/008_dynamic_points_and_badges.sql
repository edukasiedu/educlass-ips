-- ============================================================================
-- EDUCLASS IPS — Bonus Poin & Badge Otomatis Setelah Koreksi Uraian Guru
-- ============================================================================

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
  v_q RECORD;
  v_total_points NUMERIC(8,2) := 0;
  v_earned_points NUMERIC(8,2) := 0;
  v_new_score NUMERIC(5,2) := 0;
  v_pts NUMERIC(5,2);
  v_badge_id UUID;
  v_total_student_pts INTEGER := 0;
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

  IF v_attempt.attempt_number >= 3 AND v_new_score < 75 THEN
    v_new_score := 75;
  END IF;

  UPDATE public.quiz_attempts
  SET score = v_new_score, status = 'graded'
  WHERE id = p_attempt_id;

  -- Berikan bonus poin +20 dan badge Pintar Menjawab jika nilai >= 80
  IF v_new_score >= 80 THEN
    INSERT INTO public.student_points (student_id, points, source_type, source_id)
    VALUES (v_attempt.student_id, 20, 'quiz_high_score', v_attempt.quiz_id)
    ON CONFLICT (student_id, source_type, source_id) DO NOTHING;

    SELECT id INTO v_badge_id FROM public.badge_definitions WHERE badge_name = 'Pintar Menjawab' LIMIT 1;
    IF v_badge_id IS NOT NULL THEN
      INSERT INTO public.student_badges (student_id, badge_id)
      VALUES (v_attempt.student_id, v_badge_id)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- Cek total poin siswa untuk badge Bintang Kelas (>= 100 poin)
  SELECT COALESCE(SUM(points), 0) INTO v_total_student_pts
  FROM public.student_points
  WHERE student_id = v_attempt.student_id;

  IF v_total_student_pts >= 100 THEN
    SELECT id INTO v_badge_id FROM public.badge_definitions WHERE badge_name = 'Bintang Kelas' LIMIT 1;
    IF v_badge_id IS NOT NULL THEN
      INSERT INTO public.student_badges (student_id, badge_id)
      VALUES (v_attempt.student_id, v_badge_id)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN v_new_score;
END;
$$;
