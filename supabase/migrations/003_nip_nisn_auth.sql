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
