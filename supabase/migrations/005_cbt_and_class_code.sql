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
