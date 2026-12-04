import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Globe2, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialRole: UserRole = searchParams.get('role') === 'teacher' ? 'teacher' : 'student';
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [role, setRole] = useState<UserRole>(initialRole);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { data: email, error: lookupErr } = await supabase.rpc('get_login_email_by_identifier', {
      p_role: role,
      p_identifier: identifier.trim(),
    });

    if (lookupErr || !email) {
      setError(
        role === 'teacher'
          ? 'NIP tidak ditemukan atau akun belum aktif.'
          : 'NISN tidak ditemukan atau akun belum aktif.'
      );
      setLoading(false);
      return;
    }

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: String(email),
      password,
    });

    if (signInError || !data.user) {
      setError('Kata sandi salah atau email belum dikonfirmasi. Silakan periksa kembali.');
      setLoading(false);
      return;
    }

    const loadedProfile = await refreshProfile(data.user.id);
    setLoading(false);
    if (!loadedProfile) {
      setError('Profil akun tidak ditemukan di database.');
      return;
    }
    navigate(loadedProfile.role === 'teacher' ? '/guru' : '/siswa');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-sky-50 px-4 py-10 font-student">
      <div className="w-full max-w-md bg-surface rounded-3xl shadow-lg border border-slate-200 p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 justify-center">
            <div className="w-10 h-10 rounded-2xl bg-primary text-white flex items-center justify-center">
              <Globe2 className="w-6 h-6 text-accent" />
            </div>
            <span className="font-extrabold text-xl text-primary">EDUCLASS IPS</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900">Masuk ke Akunmu</h1>
          <p className="text-sm text-slate-500">
            Pilih peran lalu masukkan {role === 'teacher' ? 'NIP' : 'NISN'} dan kata sandi.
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">
              {role === 'teacher' ? 'NIP (Nomor Induk Pegawai)' : 'NISN (Nomor Induk Siswa Nasional)'}
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={role === 'teacher' ? 'Masukkan NIP Anda' : 'Masukkan NISN Anda'}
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
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="text-right">
            <Link to="/lupa-password" className="text-xs font-bold text-primary hover:underline">
              Lupa kata sandi?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-primary text-white font-extrabold hover:bg-blue-700 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Masuk sebagai {role === 'teacher' ? 'Guru' : 'Siswa'}
          </button>
        </form>

        <div className="text-center text-sm text-slate-600 pt-2 border-t border-slate-100">
          Belum punya akun?{' '}
          <Link to="/daftar" className="font-extrabold text-primary hover:underline">
            Daftar di sini
          </Link>
        </div>
      </div>
    </div>
  );
}
