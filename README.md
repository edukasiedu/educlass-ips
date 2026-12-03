# EDUCLASS IPS — Versi Revisi Lengkap

Aplikasi Learning Management System (LMS) ramah anak untuk pembelajaran IPS SD kelas 1–3, dibangun dengan **React + Vite + TypeScript + Tailwind CSS**, **Supabase**, dan hosting gratis **GitHub Pages**.

## Fitur Utama (Versi Revisi)
- **Autentikasi Sekolah:** Daftar & Login **Guru dengan NIP** dan **Siswa dengan NISN**.
- **Manajemen Kelas & Kode Kelas:** Buat kelas 1–3 SD dan generate kode kelas terenkripsi (hash).
- **Materi Terstruktur (Dropdown + Pop-up):** Susun **Kelas → Bab → Subbab → Materi** lewat pop-up modal, lengkap dengan unggah **file PDF** dan tautan video.
- **Kuis & Evaluasi Lengkap:** Kuis per Kelas/Bab/Subbab dengan 3 tipe soal (**Pilihan Ganda**, **Benar-Salah**, **Uraian**), bobot nilai per soal, gambar pada soal & opsi PG, koreksi manual uraian, dan aturan **maksimal 3x percobaan (KKM 75 otomatis pada percobaan ke-3)**.
- **Papan Pengumuman Modern:** Kategori pengumuman (`Info`, `Penting`, `Tugas`) per kelas.
- **Laporan Nilai & Ekspor Excel (.xlsx):** Filter per Kelas, Bab, dan Subbab di web, lalu unduh Excel berformat tabel rapi.

## 1. Setup Database Supabase (1-Klik)
1. Buat proyek baru di [Supabase](https://supabase.com/).
2. Buka **SQL Editor → New query**, salin seluruh isi file `supabase/setup_lengkap.sql`, lalu klik **Run**.
3. (Opsional saat uji coba) Buka **Authentication → Providers → Email** dan matikan **Confirm email** agar akun baru langsung bisa login.
4. Buka **Project Settings → API** dan catat **Project URL** serta **anon public key**.

## 2. Jalankan di Komputer Lokal
```bash
npm install
cp .env.example .env
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env
npm run dev
```

## 3. Hosting Gratis di GitHub Pages
1. Push folder proyek ini ke repository GitHub Anda (branch `main`).
2. Di GitHub: **Settings → Secrets and variables → Actions**, tambahkan secret `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. Di GitHub: **Settings → Pages → Source**, pilih **GitHub Actions**.
4. Website otomatis online di `https://<username>.github.io/<nama-repo>/`.
