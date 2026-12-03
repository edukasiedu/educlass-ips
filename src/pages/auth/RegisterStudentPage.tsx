import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Globe2, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { UserRole } from '../../types';

export function RegisterStudentPage() {
  const [searchParams] = useSearchParams();
  const initialRole: UserRole = searchParams.get('role') === 'teacher' ? 'teacher' : 'student';
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }

    if (!identifier.trim()) {
      setError(role === 'teacher' ? 'NIP wajib diisi.' : 'NISN wajib diisi.');
      return;
    }

    setLoading(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          role,
          nip: role === 'teacher' ? identifier.trim() : null,
          nisn: role === 'student' ? identifier.trim() : null,
        },
      },
    });

    if (signUpError) {
      setError(
        signUpError.message.includes('already registered')
          ? 'Email ini sudah terdaftar. Silakan masuk.'
          : 'Pendaftaran gagal. Pastikan email, NIP/NISN belum digunakan dan data valid.'
      );
      setLoading(false);
      return;
    }

    if (data.session) {
      setLoading(false);
      navigate(role === 'teacher' ? '/guru' : '/siswa');
      return;
    }

    setSuccessMsg(
      'Pendaftaran berhasil! Jika verifikasi email aktif, cek email Anda lalu masuk menggunakan ' +
        (role === 'teacher' ? 'NIP' : 'NISN') +
        ' dan kata sandi.'
    );
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-amber-50 px-4 py-10 font-student">
      <div className="w-full max-w-md bg-surface rounded-3xl shadow-lg border border-slate-200 p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 justify-center">
            <div className="w-10 h-10 rounded-2xl bg-primary text-white flex items-center justify-center">
              <Globe2 className="w-6 h-6 text-accent" />
            </div>
            <span className="font-extrabold text-xl text-primary">EDUCLASS IPS</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Daftar Akun {role === 'teacher' ? 'Guru' : 'Siswa'}
          </h1>
          <p className="text-sm text-slate-500">
            Lengkapi data diri untuk membuat akun baru.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setRole('student');
              setError('');
            }}
            className={`py-2 rounded-xl text-sm font-extrabold transition ${
              role === 'student' ? 'bg-white text-primary shadow-sm' : 'text-slate-600'
            }`}
          >
            Siswa (NISN)
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('teacher');
              setError('');
            }}
            className={`py-2 rounded-xl text-sm font-extrabold transition ${
              role === 'teacher' ? 'bg-white text-primary shadow-sm' : 'text-slate-600'
            }`}
          >
            Guru (NIP)
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-semibold">
            {error}
          </div>
        )}

        {successMsg ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-3 text-center">
            <CheckCircle2 className="w-8 h-8 text-success mx-auto" />
            <p className="text-sm font-bold">{successMsg}</p>
            <Link
              to="/login"
              className="inline-block px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-extrabold"
            >
              Ke Halaman Masuk
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={role === 'teacher' ? 'Contoh: Ibu Siti Aminah, S.Pd.' : 'Contoh: Budi Santoso'}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                {role === 'teacher' ? 'NIP' : 'NISN'}
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={role === 'teacher' ? 'Masukkan NIP' : 'Masukkan NISN'}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Kata Sandi</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-primary text-white font-extrabold hover:bg-blue-700 transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Daftar sebagai {role === 'teacher' ? 'Guru' : 'Siswa'}
            </button>
          </form>
        )}

        <div className="text-center text-sm text-slate-600 pt-2 border-t border-slate-100">
          Sudah punya akun?{' '}
          <Link to="/login" className="font-extrabold text-primary hover:underline">
            Masuk di sini
          </Link>
        </div>
      </div>
    </div>
  );
}
