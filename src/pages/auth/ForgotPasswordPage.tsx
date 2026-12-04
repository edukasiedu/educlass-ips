import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + window.location.pathname,
    });
    if (resetErr) {
      setError('Gagal mengirim email reset kata sandi. Coba beberapa saat lagi.');
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 font-student">
      <div className="w-full max-w-md bg-surface rounded-3xl shadow-lg border border-slate-200 p-7 space-y-5">
        <div className="text-center space-y-2">
          <Globe2 className="w-10 h-10 text-primary mx-auto" />
          <h1 className="text-2xl font-extrabold text-slate-900">Reset Kata Sandi</h1>
          <p className="text-sm text-slate-500">
            Kami akan mengirimkan tautan pemulihan ke email Anda.
          </p>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}
        {sent ? (
          <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-semibold text-center">
            Tautan reset kata sandi telah dikirim ke email Anda.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Masukkan email terdaftar"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-primary text-white font-extrabold hover:bg-blue-700"
            >
              Kirim Tautan Reset
            </button>
          </form>
        )}

        <div className="text-center text-sm">
          <Link to="/login" className="font-bold text-primary hover:underline">
            Kembali ke halaman masuk
          </Link>
        </div>
      </div>
    </div>
  );
}
