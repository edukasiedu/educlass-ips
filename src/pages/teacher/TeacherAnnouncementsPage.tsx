import React, { useEffect, useState } from 'react';
import { Calendar, Edit2, Megaphone, Plus, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Announcement, ClassRoom } from '../../types';

export function TeacherAnnouncementsPage() {
  const { user } = useAuth();
  const { showAlert, confirmAction } = useToast();
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [list, setList] = useState<Announcement[]>([]);
  const [modalMode, setModalMode] = useState<{ mode: 'add' | 'edit'; item?: Announcement } | null>(null);

  const [classId, setClassId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('info');

  const loadAll = async () => {
    if (!user) return;
    const [clsRes, annRes] = await Promise.all([
      supabase.from('classes').select('*').eq('teacher_id', user.id),
      supabase.from('announcements').select('*').eq('teacher_id', user.id).order('published_at', { ascending: false }),
    ]);
    const clsList = (clsRes.data as ClassRoom[]) || [];
    setClasses(clsList);
    if (!classId && clsList.length > 0) setClassId(clsList[0].id);
    setList((annRes.data as Announcement[]) || []);
  };

  useEffect(() => {
    loadAll();
  }, [user?.id]);

  const openAdd = () => {
    setTitle('');
    setContent('');
    setCategory('info');
    setModalMode({ mode: 'add' });
  };

  const openEdit = (a: Announcement) => {
    setClassId(a.class_id);
    setTitle(a.title);
    setContent(a.content);
    setCategory(a.category || 'info');
    setModalMode({ mode: 'edit', item: a });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !classId || !title.trim() || !modalMode) return;

    if (modalMode.mode === 'add') {
      const { error } = await supabase.from('announcements').insert({
        teacher_id: user.id,
        class_id: classId,
        title: title.trim(),
        content: content.trim(),
        category,
        status: 'published',
      });
      if (error) {
        showAlert('Gagal menerbitkan pengumuman.', 'error');
        return;
      }
      showAlert('Pengumuman berhasil diterbitkan!', 'success');
    } else if (modalMode.item) {
      const { error } = await supabase
        .from('announcements')
        .update({
          class_id: classId,
          title: title.trim(),
          content: content.trim(),
          category,
        })
        .eq('id', modalMode.item.id);
      if (error) {
        showAlert('Gagal memperbarui pengumuman.', 'error');
        return;
      }
      showAlert('Pengumuman berhasil diperbarui!', 'success');
    }

    setModalMode(null);
    await loadAll();
  };

  const handleDelete = async (a: Announcement) => {
    if (!(await confirmAction({ title: 'Hapus Permanen Pengumuman', message: `Hapus permanen pengumuman "${a.title}"?`, confirmText: 'Ya, Hapus', danger: true }))) return;
    const { error } = await supabase.from('announcements').delete().eq('id', a.id);
    if (error) {
      showAlert('Gagal menghapus pengumuman: ' + error.message, 'error');
      return;
    }
    showAlert('Pengumuman berhasil dihapus permanen.', 'success');
    await loadAll();
  };

  const badgeStyle = (cat?: string) => {
    if (cat === 'penting') return 'bg-red-100 text-red-700';
    if (cat === 'tugas') return 'bg-amber-100 text-amber-800';
    return 'bg-blue-100 text-primary';
  };

  const classMap = Object.fromEntries(classes.map((c) => [c.id, c.class_name]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Papan Pengumuman</h1>
          <p className="text-sm text-slate-500">Sampaikan informasi penting atau jadwal tugas untuk siswa.</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-blue-700 shadow-sm"
        >
          <Plus className="w-4 h-4" /> Buat Pengumuman
        </button>
      </div>

      {list.length === 0 ? (
        <div className="bg-surface p-10 rounded-2xl border border-slate-200 text-center space-y-2">
          <Megaphone className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-slate-600 font-medium">Belum ada pengumuman yang diterbitkan.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {list.map((a) => (
            <div key={a.id} className="bg-surface p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${badgeStyle(a.category)}`}>
                      {a.category || 'info'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                      {classMap[a.class_id] || 'Kelas'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(a)} className="p-1.5 text-slate-400 hover:text-primary" title="Edit Pengumuman">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(a)} className="p-1.5 text-slate-400 hover:text-red-600" title="Hapus Permanen">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{a.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{a.content}</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 pt-2 border-t border-slate-100">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(a.published_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalMode && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-surface rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">
                {modalMode.mode === 'add' ? 'Buat Pengumuman Baru' : 'Edit Pengumuman'}
              </h3>
              <button type="button" onClick={() => setModalMode(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={classId} onChange={(e) => setClassId(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                {classes.map((c) => <option key={c.id} value={c.id}>{c.class_name}</option>)}
              </select>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="info">Info Umum</option>
                <option value="penting">Penting</option>
                <option value="tugas">Tugas / Evaluasi</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul Pengumuman"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Isi pengumuman untuk siswa..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalMode(null)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Batal</button>
              <button type="submit" disabled={!classId} className="px-5 py-2 rounded-xl bg-primary text-white text-sm font-semibold">
                {modalMode.mode === 'add' ? 'Terbitkan' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
