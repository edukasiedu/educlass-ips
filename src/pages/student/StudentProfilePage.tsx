import React, { useState } from 'react';
import { KeyRound, Save, ShieldCheck, User } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

export function StudentProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const { showAlert, confirmAction } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const initials = (profile?.full_name || 'S')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !fullName.trim()) return;
    setSavingProfile(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim() })
      .eq('id', profile.id);
    setSavingProfile(false);
    if (error) {
      showAlert('Gagal memperbarui nama profil.', 'error');
      return;
    }
    await refreshProfile();
    showAlert('Nama profil berhasil diperbarui!', 'success');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showAlert('Kata sandi baru minimal 6 karakter.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showAlert('Konfirmasi kata sandi tidak cocok.', 'error');
      return;
    }
    if (!(await confirmAction({ title: 'Ubah Kata Sandi', message: 'Yakin ingin mengubah kata sandi akunmu?', confirmText: 'Ya, Ubah' }))) return;

    setSavingPass(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPass(false);
    if (error) {
      showAlert('Gagal mengubah kata sandi: ' + error.message, 'error');
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    showAlert('Kata sandi berhasil diperbarui!', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header Kartu Profil Modern */}
      <div className="bg-gradient-to-r from-primary to-sky-500 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row items-center gap-5">
        <div className="w-20 h-20 rounded-3xl bg-white text-primary font-extrabold text-2xl flex items-center justify-center shadow-sm shrink-0">
          {initials}
        </div>
        <div className="text-center sm:text-left space-y-1">
          <h1 className="text-2xl font-extrabold">{profile?.full_name}</h1>
          <p className="text-sm text-blue-100">{profile?.email}</p>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold mt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-accent" /> NISN: {profile?.nisn || '-'}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Form Edit Nama */}
        <form onSubmit={handleSaveProfile} className="bg-surface rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <User className="w-5 h-5 text-primary" /> Data Diri
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">NISN</label>
            <input
              type="text"
              disabled
              value={profile?.nisn || '-'}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-blue-700"
          >
            <Save className="w-4 h-4" /> {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </form>

        {/* Form Ubah Password */}
        <form onSubmit={handleChangePassword} className="bg-surface rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <KeyRound className="w-5 h-5 text-amber-500" /> Ubah Kata Sandi
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Kata Sandi Baru</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Ulangi Kata Sandi Baru</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ketik ulang kata sandi"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <button
            type="submit"
            disabled={savingPass}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-extrabold hover:bg-amber-600"
          >
            <KeyRound className="w-4 h-4" /> {savingPass ? 'Memproses...' : 'Perbarui Kata Sandi'}
          </button>
        </form>
      </div>
    </div>
  );
}
