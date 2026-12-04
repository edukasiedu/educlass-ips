import React, { useEffect, useState } from 'react';
import { Copy, Edit2, KeyRound, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { ClassRoom } from '../../types';

export function TeacherClassesPage() {
  const { user } = useAuth();
  const { showAlert, confirmAction } = useToast();
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [className, setClassName] = useState('');
  const [gradeLevel, setGradeLevel] = useState<1 | 2 | 3>(1);
  const [academicYear, setAcademicYear] = useState('2026/2027');
  const [loading, setLoading] = useState(true);

  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [editName, setEditName] = useState('');
  const [editGrade, setEditGrade] = useState<1 | 2 | 3>(1);
  const [editYear, setEditYear] = useState('');

  const loadClasses = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('classes')
      .select('*')
      .eq('teacher_id', user.id)
      .order('created_at', { ascending: false });
    setClasses((data as ClassRoom[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    loadClasses();
  }, [user?.id]);

  const generateCodeString = (grade: number) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let rand = '';
    for (let i = 0; i < 4; i++) rand += chars[Math.floor(Math.random() * chars.length)];
    return `IPS${grade}-${rand}`;
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !className.trim()) return;

    const code = generateCodeString(gradeLevel);
    const { data: created, error } = await supabase
      .from('classes')
      .insert({
        teacher_id: user.id,
        class_name: className.trim(),
        grade_level: gradeLevel,
        academic_year: academicYear.trim(),
        join_code: code,
      })
      .select()
      .single();

    if (error || !created) {
      showAlert('Gagal membuat kelas baru: ' + (error?.message || ''), 'error');
      return;
    }

    const { error: codeErr } = await supabase.rpc('create_class_join_code', {
      p_class_id: created.id,
      p_plain_code: code,
      p_expires_days: 90,
    });
    if (codeErr) {
      showAlert('Kelas dibuat, tetapi gagal mendaftarkan hash kode: ' + codeErr.message, 'error');
    } else {
      showAlert(`Kelas "${created.class_name}" berhasil dibuat dengan kode ${code}`, 'success');
    }
    setClassName('');
    await loadClasses();
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass || !editName.trim()) return;
    const { error } = await supabase
      .from('classes')
      .update({
        class_name: editName.trim(),
        grade_level: editGrade,
        academic_year: editYear.trim(),
      })
      .eq('id', editingClass.id);

    if (error) {
      showAlert('Gagal memperbarui kelas: ' + error.message, 'error');
      return;
    }
    setEditingClass(null);
    showAlert('Data kelas berhasil diperbarui!', 'success');
    await loadClasses();
  };

  const handleRegenerateCode = async (cls: ClassRoom) => {
    if (!(await confirmAction({ title: 'Buat Kode Kelas Baru', message: `Buat kode baru untuk kelas ${cls.class_name}? Kode lama tidak akan berlaku lagi.`, confirmText: 'Ya, Buat Baru' }))) {
      return;
    }
    const code = generateCodeString(cls.grade_level);
    const { error } = await supabase.rpc('create_class_join_code', {
      p_class_id: cls.id,
      p_plain_code: code,
      p_expires_days: 90,
    });
    if (error) {
      showAlert('Gagal memperbarui kode kelas: ' + error.message, 'error');
      return;
    }
    showAlert(`Kode kelas ${cls.class_name} diperbarui menjadi ${code}`, 'success');
    await loadClasses();
  };

  const handleDeleteClass = async (cls: ClassRoom) => {
    if (!(await confirmAction({ title: 'Hapus Permanen Kelas', message: `Hapus permanen kelas "${cls.class_name}" beserta seluruh materi, kuis, dan data di dalamnya?`, confirmText: 'Ya, Hapus Permanen', danger: true }))) {
      return;
    }
    const { error } = await supabase.from('classes').delete().eq('id', cls.id);
    if (error) {
      showAlert('Gagal menghapus kelas: ' + error.message, 'error');
      return;
    }
    showAlert(`Kelas "${cls.class_name}" berhasil dihapus permanen.`, 'success');
    await loadClasses();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Manajemen Kelas</h1>

      <form
        onSubmit={handleCreateClass}
        className="bg-surface p-5 rounded-2xl border border-slate-200 grid sm:grid-cols-4 gap-3 items-end"
      >
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Kelas</label>
          <input
            type="text"
            required
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Contoh: Kelas 1A"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tingkat</label>
          <select
            value={gradeLevel}
            onChange={(e) => setGradeLevel(Number(e.target.value) as 1 | 2 | 3)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          >
            <option value={1}>Kelas 1 SMP (VII)</option>
            <option value={2}>Kelas 2 SMP (VIII)</option>
            <option value={3}>Kelas 3 SMP (IX)</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Tambah Kelas
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500">Memuat daftar kelas...</p>
      ) : classes.length === 0 ? (
        <div className="bg-surface p-8 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
          Belum ada kelas. Buat kelas pertamamu di atas.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {classes.map((cls) => (
            <div key={cls.id} className="bg-surface p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-primary text-xs font-bold">
                    Kelas {cls.grade_level} SMP • {cls.academic_year}
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">{cls.class_name}</h2>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingClass(cls);
                      setEditName(cls.class_name);
                      setEditGrade(cls.grade_level);
                      setEditYear(cls.academic_year);
                    }}
                    className="p-2 text-slate-400 hover:text-primary rounded-lg"
                    title="Edit Kelas"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteClass(cls)}
                    className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                    title="Hapus Permanen Kelas"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-primary" />
                  <span className="text-sm font-extrabold tracking-wider text-slate-900">
                    {cls.join_code || 'Belum ada kode'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {cls.join_code && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(cls.join_code || '');
                        showAlert('Kode kelas berhasil disalin!', 'info');
                      }}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-primary"
                      title="Salin Kode"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRegenerateCode(cls)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Buat Kode Baru
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Edit Kelas */}
      {editingClass && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleEditSave} className="bg-surface rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">Edit Data Kelas</h3>
              <button type="button" onClick={() => setEditingClass(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Kelas</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Tingkat</label>
                <select
                  value={editGrade}
                  onChange={(e) => setEditGrade(Number(e.target.value) as 1 | 2 | 3)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value={1}>Kelas 1 SMP (VII)</option>
                  <option value={2}>Kelas 2 SMP (VIII)</option>
                  <option value={3}>Kelas 3 SMP (IX)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Tahun Ajaran</label>
                <input
                  type="text"
                  required
                  value={editYear}
                  onChange={(e) => setEditYear(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingClass(null)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Batal</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold">Simpan Perubahan</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
