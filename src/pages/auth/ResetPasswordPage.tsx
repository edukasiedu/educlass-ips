import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Globe2, KeyRound } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { showAlert } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      showAlert('Kata sandi baru minimal 6 karakter.', 'error');
      return;
    }
    if (password !== confirm) {
      showAlert('Konfirmasi kata sandi tidak cocok.', 'error');
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      showAlert('Gagal memperbarui kata sandi: ' + error.message, 'error');
      return;
    }
    showAlert('Kata sandi berhasil diperbarui! Silakan masuk dengan sandi baru.', 'success');
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 font-student">
      <div className="w-full max-w-md bg-surface rounded-3xl shadow-lg border border-slate-200 p-7 space-y-5">
        <div className="text-center space-y-2">
          <Globe2 className="w-10 h-10 text-primary mx-auto" />
          <h1 className="text-2xl font-extrabold text-slate-900">Buat Kata Sandi Baru</h1>
          <p className="text-sm text-slate-500">Masukkan kata sandi baru untuk akun EDUCLASS IPS Anda.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Kata Sandi Baru</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Ulangi Kata Sandi Baru</label>
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Ketik ulang kata sandi"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-primary text-white font-extrabold hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <KeyRound className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
          </button>
        </form>

        <div className="text-center text-sm">
          <Link to="/login" className="font-bold text-primary hover:underline">
            Kembali ke halaman masuk
          </Link>
        </div>
      </div>
    </div>
  );
}
