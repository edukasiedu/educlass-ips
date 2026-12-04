import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Edit2, FileText, FolderPlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Chapter, ClassRoom, LearningMaterial, Subchapter } from '../../types';

export function TeacherMaterialsPage() {
  const { user } = useAuth();
  const { showAlert, confirmAction } = useToast();
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [subchapters, setSubchapters] = useState<Subchapter[]>([]);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [openChapterIds, setOpenChapterIds] = useState<Record<string, boolean>>({});

  // Modal Bab (Tambah / Edit)
  const [chapterModal, setChapterModal] = useState<{ mode: 'add' | 'edit'; item?: Chapter } | null>(null);
  const [chapterTitle, setChapterTitle] = useState('');

  // Modal Subbab (Tambah / Edit)
  const [subModal, setSubModal] = useState<{ mode: 'add' | 'edit'; chapterId: string; item?: Subchapter } | null>(null);
  const [subTitle, setSubTitle] = useState('');

  // Modal Materi (Tambah / Edit)
  const [matModal, setMatModal] = useState<{
    mode: 'add' | 'edit';
    chapterId: string;
    subchapterId: string;
    topicName: string;
    item?: LearningMaterial;
  } | null>(null);
  const [title, setTitle] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [body, setBody] = useState('');
  const [summary, setSummary] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [existingPdfUrl, setExistingPdfUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [saving, setSaving] = useState(false);

  const loadClasses = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('classes')
      .select('*')
      .eq('teacher_id', user.id)
      .order('grade_level', { ascending: true });
    const list = (data as ClassRoom[]) || [];
    setClasses(list);
    if (!selectedClassId && list.length > 0) setSelectedClassId(list[0].id);
  };

  const loadHierarchy = async (classId: string) => {
    if (!classId) return;
    const [chRes, matRes] = await Promise.all([
      supabase.from('chapters').select('*').eq('class_id', classId).order('order_number', { ascending: true }),
      supabase.from('learning_materials').select('*').eq('class_id', classId).order('created_at', { ascending: true }),
    ]);
    const chList = (chRes.data as Chapter[]) || [];
    setChapters(chList);
    setMaterials((matRes.data as LearningMaterial[]) || []);

    if (chList.length > 0) {
      const { data: subData } = await supabase
        .from('subchapters')
        .select('*')
        .in('chapter_id', chList.map((c) => c.id))
        .order('order_number', { ascending: true });
      setSubchapters((subData as Subchapter[]) || []);
    } else {
      setSubchapters([]);
    }
  };

  useEffect(() => {
    loadClasses();
  }, [user?.id]);

  useEffect(() => {
    if (selectedClassId) loadHierarchy(selectedClassId);
  }, [selectedClassId]);

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedClassId || !chapterModal || !chapterTitle.trim()) return;

    if (chapterModal.mode === 'add') {
      const { data, error } = await supabase
        .from('chapters')
        .insert({
          class_id: selectedClassId,
          teacher_id: user.id,
          title: chapterTitle.trim(),
          order_number: chapters.length + 1,
        })
        .select()
        .single();
      if (error) {
        showAlert('Gagal menambah bab: ' + error.message, 'error');
        return;
      }
      if (data) setOpenChapterIds((prev) => ({ ...prev, [data.id]: true }));
      showAlert('Bab baru berhasil ditambahkan!', 'success');
    } else if (chapterModal.item) {
      const { error } = await supabase
        .from('chapters')
        .update({ title: chapterTitle.trim() })
        .eq('id', chapterModal.item.id);
      if (error) {
        showAlert('Gagal memperbarui bab: ' + error.message, 'error');
        return;
      }
      showAlert('Judul bab berhasil diperbarui!', 'success');
    }

    setChapterModal(null);
    setChapterTitle('');
    await loadHierarchy(selectedClassId);
  };

  const handleDeleteChapter = async (ch: Chapter) => {
    if (!(await confirmAction({ title: 'Hapus Permanen Bab', message: `Hapus permanen "${ch.title}" beserta seluruh subbab di dalamnya?`, confirmText: 'Ya, Hapus', danger: true }))) return;
    const { error } = await supabase.from('chapters').delete().eq('id', ch.id);
    if (error) {
      showAlert('Gagal menghapus bab: ' + error.message, 'error');
      return;
    }
    showAlert('Bab berhasil dihapus permanen.', 'success');
    await loadHierarchy(selectedClassId);
  };

  const handleSaveSubchapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subModal || !subTitle.trim()) return;

    if (subModal.mode === 'add') {
      const count = subchapters.filter((s) => s.chapter_id === subModal.chapterId).length;
      const { error } = await supabase.from('subchapters').insert({
        chapter_id: subModal.chapterId,
        title: subTitle.trim(),
        order_number: count + 1,
      });
      if (error) {
        showAlert('Gagal menambah subbab: ' + error.message, 'error');
        return;
      }
      showAlert('Subbab berhasil ditambahkan!', 'success');
    } else if (subModal.item) {
      const { error } = await supabase
        .from('subchapters')
        .update({ title: subTitle.trim() })
        .eq('id', subModal.item.id);
      if (error) {
        showAlert('Gagal memperbarui subbab: ' + error.message, 'error');
        return;
      }
      showAlert('Subbab berhasil diperbarui!', 'success');
    }

    setSubModal(null);
    setSubTitle('');
    await loadHierarchy(selectedClassId);
  };

  const handleDeleteSubchapter = async (sub: Subchapter) => {
    if (!(await confirmAction({ title: 'Hapus Permanen Subbab', message: `Hapus permanen subbab "${sub.title}"?`, confirmText: 'Ya, Hapus', danger: true }))) return;
    const { error } = await supabase.from('subchapters').delete().eq('id', sub.id);
    if (error) {
      showAlert('Gagal menghapus subbab: ' + error.message, 'error');
      return;
    }
    showAlert('Subbab berhasil dihapus permanen.', 'success');
    await loadHierarchy(selectedClassId);
  };

  const openMaterialAdd = (chapterId: string, subchapterId: string, topicName: string) => {
    setTitle('');
    setObjectivesText('');
    setBody('');
    setSummary('');
    setVideoUrl('');
    setPdfFile(null);
    setExistingPdfUrl(null);
    setStatus('published');
    setMatModal({ mode: 'add', chapterId, subchapterId, topicName });
  };

  const openMaterialEdit = (m: LearningMaterial) => {
    setTitle(m.title);
    setObjectivesText((m.objectives || []).join('\n'));
    setBody(m.content?.body || '');
    setSummary(m.summary || '');
    setVideoUrl(m.video_url || '');
    setPdfFile(null);
    setExistingPdfUrl(m.pdf_url || null);
    setStatus(m.status === 'draft' ? 'draft' : 'published');
    setMatModal({
      mode: 'edit',
      chapterId: m.chapter_id || '',
      subchapterId: m.subchapter_id || '',
      topicName: m.topic,
      item: m,
    });
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedClassId || !matModal || !title.trim()) return;
    setSaving(true);

    let pdfUrl: string | null = existingPdfUrl;
    if (pdfFile) {
      const safeName = `${Date.now()}-${pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error: upErr } = await supabase.storage
        .from('material-pdfs')
        .upload(safeName, pdfFile, { contentType: 'application/pdf' });
      if (upErr) {
        showAlert('Gagal upload PDF: ' + upErr.message, 'error');
        setSaving(false);
        return;
      }
      const { data: pub } = supabase.storage.from('material-pdfs').getPublicUrl(safeName);
      pdfUrl = pub.publicUrl;
    }

    const objectives = objectivesText.split('\n').map((s) => s.trim()).filter(Boolean);

    if (matModal.mode === 'add') {
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4);
      const { error } = await supabase.from('learning_materials').insert({
        class_id: selectedClassId,
        teacher_id: user.id,
        chapter_id: matModal.chapterId,
        subchapter_id: matModal.subchapterId,
        title: title.trim(),
        slug,
        topic: matModal.topicName,
        objectives,
        content: { body },
        summary: summary.trim() || null,
        video_url: videoUrl.trim() || null,
        pdf_url: pdfUrl,
        status,
        published_at: status === 'published' ? new Date().toISOString() : null,
      });
      setSaving(false);
      if (error) {
        showAlert('Gagal menyimpan materi: ' + error.message, 'error');
        return;
      }
      showAlert('Materi baru berhasil disimpan!', 'success');
    } else if (matModal.item) {
      const { error } = await supabase
        .from('learning_materials')
        .update({
          title: title.trim(),
          objectives,
          content: { body },
          summary: summary.trim() || null,
          video_url: videoUrl.trim() || null,
          pdf_url: pdfUrl,
          status,
          published_at: status === 'published' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', matModal.item.id);
      setSaving(false);
      if (error) {
        showAlert('Gagal memperbarui materi: ' + error.message, 'error');
        return;
      }
      showAlert('Materi berhasil diperbarui!', 'success');
    }

    setMatModal(null);
    await loadHierarchy(selectedClassId);
  };

  const togglePublish = async (m: LearningMaterial) => {
    const next = m.status === 'published' ? 'draft' : 'published';
    await supabase
      .from('learning_materials')
      .update({ status: next, published_at: next === 'published' ? new Date().toISOString() : null })
      .eq('id', m.id);
    showAlert(`Status materi diubah menjadi ${next === 'published' ? 'Diterbitkan' : 'Draft'}.`, 'info');
    await loadHierarchy(selectedClassId);
  };

  const handleDeleteMaterial = async (m: LearningMaterial) => {
    if (!(await confirmAction({ title: 'Hapus Permanen Materi', message: `Hapus permanen materi "${m.title}" dari database?`, confirmText: 'Ya, Hapus', danger: true }))) return;
    const { error } = await supabase.from('learning_materials').delete().eq('id', m.id);
    if (error) {
      showAlert('Gagal menghapus materi: ' + error.message, 'error');
      return;
    }
    showAlert('Materi berhasil dihapus permanen.', 'success');
    await loadHierarchy(selectedClassId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Materi Pembelajaran IPS</h1>
          <p className="text-sm text-slate-500">Pilih kelas, kelola Bab, Subbab, dan Materi (lengkap dengan Edit & Hapus).</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-surface text-sm font-semibold"
          >
            {classes.length === 0 && <option value="">Belum ada kelas</option>}
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.class_name} (Kelas {c.grade_level} SMP)
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setChapterTitle('');
              setChapterModal({ mode: 'add' });
            }}
            disabled={!selectedClassId}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            <FolderPlus className="w-4 h-4" /> Tambah Bab
          </button>
        </div>
      </div>

      {chapters.length === 0 ? (
        <div className="bg-surface p-10 rounded-2xl border border-slate-200 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-slate-600 font-medium">Belum ada Bab untuk kelas ini.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {chapters.map((ch) => {
            const isOpen = !!openChapterIds[ch.id];
            const chSubs = subchapters.filter((s) => s.chapter_id === ch.id);
            return (
              <div key={ch.id} className="bg-surface rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between bg-slate-50/70 gap-3">
                  <button
                    type="button"
                    onClick={() => setOpenChapterIds((prev) => ({ ...prev, [ch.id]: !prev[ch.id] }))}
                    className="flex items-start sm:items-center gap-2.5 text-left font-bold text-slate-900 min-w-0 flex-1"
                  >
                    {isOpen ? <ChevronDown className="w-5 h-5 text-primary shrink-0 mt-0.5 sm:mt-0" /> : <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />}
                    <span className="break-words">{ch.title}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-primary shrink-0">
                      {chSubs.length} Subbab
                    </span>
                  </button>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSubTitle('');
                        setSubModal({ mode: 'add', chapterId: ch.id });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-primary hover:bg-blue-50"
                    >
                      <Plus className="w-3.5 h-3.5" /> Subbab
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setChapterTitle(ch.title);
                        setChapterModal({ mode: 'edit', item: ch });
                      }}
                      className="p-1.5 text-slate-400 hover:text-primary"
                      title="Edit Bab"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteChapter(ch)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      title="Hapus Permanen Bab"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="p-5 space-y-4 border-t border-slate-200">
                    {chSubs.length === 0 ? (
                      <p className="text-sm text-slate-400 italic">Belum ada subbab.</p>
                    ) : (
                      chSubs.map((sub) => {
                        const subMats = materials.filter((m) => m.subchapter_id === sub.id);
                        return (
                          <div key={sub.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="font-bold text-slate-800 break-words">{sub.title}</div>
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openMaterialAdd(ch.id, sub.id, `${ch.title} — ${sub.title}`)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-blue-700"
                                >
                                  <Plus className="w-3.5 h-3.5" /> Tambah Materi
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSubTitle(sub.title);
                                    setSubModal({ mode: 'edit', chapterId: ch.id, item: sub });
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-primary"
                                  title="Edit Subbab"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSubchapter(sub)}
                                  className="p-1.5 text-slate-400 hover:text-red-600"
                                  title="Hapus Permanen Subbab"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {subMats.length === 0 ? (
                              <p className="text-xs text-slate-400">Belum ada materi pada subbab ini.</p>
                            ) : (
                              <div className="space-y-2">
                                {subMats.map((m) => (
                                  <div
                                    key={m.id}
                                    className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-2.5">
                                      <BookOpen className="w-4 h-4 text-primary shrink-0" />
                                      <div>
                                        <div className="font-semibold text-sm text-slate-900">{m.title}</div>
                                        {m.pdf_url && (
                                          <a
                                            href={m.pdf_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-0.5"
                                          >
                                            <FileText className="w-3.5 h-3.5" /> Lihat File PDF
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => togglePublish(m)}
                                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                                          m.status === 'published'
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : 'bg-amber-100 text-amber-700'
                                        }`}
                                      >
                                        {m.status === 'published' ? 'Diterbitkan' : 'Draft'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openMaterialEdit(m)}
                                        className="p-1.5 text-slate-400 hover:text-primary"
                                        title="Edit Materi"
                                      >
                                        <Edit2 className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteMaterial(m)}
                                        className="p-1.5 text-slate-400 hover:text-red-600"
                                        title="Hapus Permanen Materi"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL BAB */}
      {chapterModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveChapter} className="bg-surface rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">
                {chapterModal.mode === 'add' ? 'Tambah Bab Baru' : 'Edit Judul Bab'}
              </h3>
              <button type="button" onClick={() => setChapterModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input
              type="text"
              required
              value={chapterTitle}
              onChange={(e) => setChapterTitle(e.target.value)}
              placeholder="Contoh: Bab 1 - Mengenal Diri dan Keluarga"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setChapterModal(null)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Batal</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold">Simpan</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL SUBBAB */}
      {subModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveSubchapter} className="bg-surface rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">
                {subModal.mode === 'add' ? 'Tambah Subbab' : 'Edit Subbab'}
              </h3>
              <button type="button" onClick={() => setSubModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input
              type="text"
              required
              value={subTitle}
              onChange={(e) => setSubTitle(e.target.value)}
              placeholder="Contoh: 1.1 Anggota Keluarga di Rumah"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSubModal(null)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Batal</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold">Simpan</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL MATERI */}
      {matModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveMaterial} className="bg-surface rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  {matModal.mode === 'add' ? 'Tambah Materi Baru' : 'Edit Materi'}
                </h3>
                <p className="text-xs text-slate-500">{matModal.topicName}</p>
              </div>
              <button type="button" onClick={() => setMatModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul Materi"
                className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="published">Terbitkan Langsung</option>
                <option value="draft">Simpan sebagai Draft</option>
              </select>
            </div>

            <textarea
              rows={2}
              value={objectivesText}
              onChange={(e) => setObjectivesText(e.target.value)}
              placeholder="Tujuan Pembelajaran (pisahkan tiap poin dengan baris baru)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />

            <textarea
              rows={4}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Isi materi pembelajaran..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />

            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Rangkuman singkat (opsional)"
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Link Video YouTube (opsional)"
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <Upload className="w-4 h-4 text-primary" />
                <span>
                  {pdfFile
                    ? `File baru: ${pdfFile.name}`
                    : existingPdfUrl
                    ? 'PDF sudah ada (klik untuk mengganti)'
                    : 'Unggah Materi PDF (opsional)'}
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setMatModal(null)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Batal</button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Materi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
