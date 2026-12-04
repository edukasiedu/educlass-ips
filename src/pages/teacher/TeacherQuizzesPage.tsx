import React, { useEffect, useState } from 'react';
import { CheckSquare, ClipboardCheck, Edit2, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Chapter, ClassRoom, Quiz, Subchapter } from '../../types';

type QType = 'multiple_choice' | 'true_false' | 'short_answer';

interface DraftOption {
  text: string;
  image_url: string;
  is_correct: boolean;
}

interface DraftQuestion {
  question_text: string;
  question_type: QType;
  points: number;
  image_url: string;
  options: DraftOption[];
}

const emptyQuestion = (): DraftQuestion => ({
  question_text: '',
  question_type: 'multiple_choice',
  points: 10,
  image_url: '',
  options: [
    { text: '', image_url: '', is_correct: true },
    { text: '', image_url: '', is_correct: false },
    { text: '', image_url: '', is_correct: false },
    { text: '', image_url: '', is_correct: false },
  ],
});

export function TeacherQuizzesPage() {
  const { user } = useAuth();
  const { showAlert, confirmAction } = useToast();
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [subchapters, setSubchapters] = useState<Subchapter[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [pendingCounts, setPendingCounts] = useState<Record<string, number>>({});

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [classId, setClassId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [subchapterId, setSubchapterId] = useState('');
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(15);
  const [questions, setQuestions] = useState<DraftQuestion[]>([emptyQuestion()]);
  const [saving, setSaving] = useState(false);

  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDuration, setEditDuration] = useState(15);
  const [editStatus, setEditStatus] = useState<'published' | 'draft'>('published');

  const [gradingQuiz, setGradingQuiz] = useState<Quiz | null>(null);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [selectedAttempt, setSelectedAttempt] = useState<any | null>(null);
  const [essayScores, setEssayScores] = useState<Record<string, string>>({});

  const loadAll = async () => {
    if (!user) return;
    const [clsRes, qRes] = await Promise.all([
      supabase.from('classes').select('*').eq('teacher_id', user.id).eq('status', 'active'),
      supabase.from('quizzes').select('*').eq('teacher_id', user.id).neq('status', 'archived').order('created_at', { ascending: false }),
    ]);
    const clsList = (clsRes.data as ClassRoom[]) || [];
    const qList = (qRes.data as Quiz[]) || [];
    setClasses(clsList);
    if (!classId && clsList.length > 0) setClassId(clsList[0].id);
    setQuizzes(qList);

    if (qList.length > 0) {
      const { data: subAtts } = await supabase
        .from('quiz_attempts')
        .select('quiz_id')
        .in('quiz_id', qList.map((q) => q.id))
        .eq('status', 'submitted');
      const counts: Record<string, number> = {};
      for (const a of subAtts || []) {
        counts[a.quiz_id] = (counts[a.quiz_id] || 0) + 1;
      }
      setPendingCounts(counts);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user?.id]);

  useEffect(() => {
    if (!classId) return;
    supabase
      .from('chapters')
      .select('*')
      .eq('class_id', classId)
      .order('order_number')
      .then(({ data }) => {
        setChapters((data as Chapter[]) || []);
        setChapterId('');
        setSubchapterId('');
      });
  }, [classId]);

  useEffect(() => {
    if (!chapterId) {
      setSubchapters([]);
      setSubchapterId('');
      return;
    }
    supabase
      .from('subchapters')
      .select('*')
      .eq('chapter_id', chapterId)
      .order('order_number')
      .then(({ data }) => {
        setSubchapters((data as Subchapter[]) || []);
        setSubchapterId('');
      });
  }, [chapterId]);

  const uploadQuizImage = async (file: File): Promise<string | null> => {
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error } = await supabase.storage.from('quiz-images').upload(safeName, file);
    if (error) {
      showAlert('Gagal mengunggah gambar: ' + error.message, 'error');
      return null;
    }
    const { data } = supabase.storage.from('quiz-images').getPublicUrl(safeName);
    return data.publicUrl;
  };

  const handleTypeChange = (qi: number, newType: QType) => {
    const copy = [...questions];
    copy[qi].question_type = newType;
    if (newType === 'true_false') {
      copy[qi].options = [
        { text: 'Benar', image_url: '', is_correct: true },
        { text: 'Salah', image_url: '', is_correct: false },
      ];
    } else if (newType === 'multiple_choice' && copy[qi].options.length < 4) {
      copy[qi].options = [
        { text: '', image_url: '', is_correct: true },
        { text: '', image_url: '', is_correct: false },
        { text: '', image_url: '', is_correct: false },
        { text: '', image_url: '', is_correct: false },
      ];
    }
    setQuestions(copy);
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !classId || !title.trim()) return;
    setSaving(true);

    const { data: quizData, error: qErr } = await supabase
      .from('quizzes')
      .insert({
        class_id: classId,
        teacher_id: user.id,
        chapter_id: chapterId || null,
        subchapter_id: subchapterId || null,
        title: title.trim(),
        duration_minutes: duration,
        passing_score: 75,
        max_attempts: 3,
        status: 'published',
      })
      .select()
      .single();

    if (qErr || !quizData) {
      showAlert('Gagal menerbitkan kuis.', 'error');
      setSaving(false);
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question_text.trim()) continue;
      const { data: qq } = await supabase
        .from('quiz_questions')
        .insert({
          quiz_id: quizData.id,
          question_text: q.question_text.trim(),
          question_type: q.question_type,
          image_url: q.image_url || null,
          points: q.points || 10,
          order_number: i + 1,
        })
        .select()
        .single();

      if (qq && q.question_type !== 'short_answer') {
        const opts = q.options
          .filter((o) => o.text.trim() || o.image_url)
          .map((o, idx) => ({
            question_id: qq.id,
            option_text: o.text.trim() || `Opsi ${idx + 1}`,
            option_image: o.image_url || null,
            is_correct: o.is_correct,
            order_number: idx + 1,
          }));
        if (opts.length > 0) {
          await supabase.from('quiz_options').insert(opts);
        }
      }
    }

    setSaving(false);
    setTitle('');
    setQuestions([emptyQuestion()]);
    setShowCreateModal(false);
    showAlert('Kuis berhasil diterbitkan untuk siswa!', 'success');
    await loadAll();
  };

  const openGrading = async (q: Quiz) => {
    setGradingQuiz(q);
    setSelectedAttempt(null);
    const { data } = await supabase
      .from('quiz_attempts')
      .select('*, profiles(full_name, nisn), quiz_answers(*, quiz_questions(*))')
      .eq('quiz_id', q.id)
      .order('created_at', { ascending: false });
    setAttempts(data || []);
  };

  const handleSaveEssayGrades = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAttempt) return;
    const numericScores: Record<string, number> = {};
    for (const [k, v] of Object.entries(essayScores)) {
      numericScores[k] = Number(v || 0);
    }
    const { data: newScore, error } = await supabase.rpc('grade_essay_answers', {
      p_attempt_id: selectedAttempt.id,
      p_scores: numericScores,
    });
    if (error) {
      showAlert('Gagal menyimpan nilai uraian.', 'error');
      return;
    }
    showAlert(`Nilai berhasil disimpan! Nilai akhir siswa: ${newScore}`, 'success');
    if (gradingQuiz) await openGrading(gradingQuiz);
    await loadAll();
  };

  const handleEditQuizSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuiz || !editTitle.trim()) return;
    const { error } = await supabase
      .from('quizzes')
      .update({
        title: editTitle.trim(),
        duration_minutes: editDuration,
        status: editStatus,
      })
      .eq('id', editingQuiz.id);
    if (error) {
      showAlert('Gagal memperbarui kuis: ' + error.message, 'error');
      return;
    }
    setEditingQuiz(null);
    showAlert('Pengaturan kuis berhasil diperbarui!', 'success');
    await loadAll();
  };

  const deleteQuiz = async (q: Quiz) => {
    if (!(await confirmAction({ title: 'Hapus Permanen Kuis', message: `Hapus permanen kuis "${q.title}" beserta seluruh soal dan riwayat nilainya?`, confirmText: 'Ya, Hapus', danger: true }))) return;
    const { error } = await supabase.from('quizzes').delete().eq('id', q.id);
    if (error) {
      showAlert('Gagal menghapus kuis: ' + error.message, 'error');
      return;
    }
    showAlert('Kuis berhasil dihapus permanen.', 'success');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kuis & Evaluasi</h1>
          <p className="text-sm text-slate-500">KKM 75 • Maksimal 3x percobaan (remidi otomatis 75 di percobaan ke-3)</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Buat Kuis Baru
        </button>
      </div>

      <div className="space-y-3">
        {quizzes.length === 0 ? (
          <div className="bg-surface p-8 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
            Belum ada kuis. Klik <strong>Buat Kuis Baru</strong> untuk memulai.
          </div>
        ) : (
          quizzes.map((q) => {
            const pending = pendingCounts[q.id] || 0;
            return (
              <div key={q.id} className="bg-surface p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ClipboardCheck className="w-5 h-5 text-primary shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{q.title}</span>
                      {pending > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                          {pending} Perlu Nilai Uraian
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      Durasi {q.duration_minutes} menit • KKM {q.passing_score} • Maks {q.max_attempts}x percobaan
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openGrading(q)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-primary text-xs font-bold hover:bg-blue-100"
                  >
                    <CheckSquare className="w-3.5 h-3.5" /> Hasil & Nilai Uraian
                  </button>
                  <button
                    onClick={() => {
                      setEditingQuiz(q);
                      setEditTitle(q.title);
                      setEditDuration(q.duration_minutes);
                      setEditStatus(q.status === 'draft' ? 'draft' : 'published');
                    }}
                    className="p-2 text-slate-400 hover:text-primary"
                    title="Edit Kuis"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteQuiz(q)} className="p-2 text-slate-400 hover:text-red-600" title="Hapus Permanen Kuis">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL BUAT KUIS */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleCreateQuiz} className="bg-surface rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-bold text-lg text-slate-900">Buat Kuis Baru</h2>
              <button type="button" onClick={() => setShowCreateModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Kelas</label>
                <select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.class_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Bab (Opsional)</label>
                <select value={chapterId} onChange={(e) => setChapterId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">-- Semua Bab --</option>
                  {chapters.map((ch) => <option key={ch.id} value={ch.id}>{ch.title}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Subbab (Opsional)</label>
                <select value={subchapterId} onChange={(e) => setSubchapterId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">-- Semua Subbab --</option>
                  {subchapters.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Judul Kuis</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Kuis Bab 1"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Durasi Pengerjaan (Menit)</label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  placeholder="15"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="space-y-4">
              {questions.map((q, qi) => (
                <div key={qi} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-800">Soal {qi + 1}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={q.question_type}
                        onChange={(e) => handleTypeChange(qi, e.target.value as QType)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                      >
                        <option value="multiple_choice">Pilihan Ganda</option>
                        <option value="true_false">Benar - Salah</option>
                        <option value="short_answer">Uraian (Nilai Manual)</option>
                      </select>
                      <div className="flex items-center gap-1 text-xs">
                        <span>Bobot:</span>
                        <input
                          type="number"
                          min={1}
                          value={q.points}
                          onChange={(e) => {
                            const copy = [...questions];
                            copy[qi].points = Number(e.target.value);
                            setQuestions(copy);
                          }}
                          className="w-16 px-2 py-1 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    required
                    value={q.question_text}
                    onChange={(e) => {
                      const copy = [...questions];
                      copy[qi].question_text = e.target.value;
                      setQuestions(copy);
                    }}
                    placeholder="Tulis pertanyaan..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />

                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-100">
                      <ImagePlus className="w-3.5 h-3.5 text-primary" />
                      <span>{q.image_url ? 'Ganti Gambar Soal' : 'Upload Gambar Soal'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await uploadQuizImage(file);
                          if (url) {
                            const copy = [...questions];
                            copy[qi].image_url = url;
                            setQuestions(copy);
                          }
                        }}
                      />
                    </label>
                    {q.image_url && <img src={q.image_url} alt="Soal" className="h-10 rounded border" />}
                  </div>

                  {q.question_type !== 'short_answer' && (
                    <div className="space-y-2 pt-1">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2 w-full">
                          <input
                            type="radio"
                            name={`correct-${qi}`}
                            checked={opt.is_correct}
                            className="shrink-0"
                            onChange={() => {
                              const copy = [...questions];
                              copy[qi].options = copy[qi].options.map((o, idx) => ({ ...o, is_correct: idx === oi }));
                              setQuestions(copy);
                            }}
                          />
                          {q.question_type === 'multiple_choice' && (
                            <span className="w-5 text-xs font-extrabold text-slate-600 shrink-0">
                              {['A', 'B', 'C', 'D'][oi] || oi + 1}.
                            </span>
                          )}
                          <input
                            type="text"
                            required={q.question_type === 'multiple_choice' && !opt.image_url}
                            readOnly={q.question_type === 'true_false'}
                            value={opt.text}
                            onChange={(e) => {
                              const copy = [...questions];
                              copy[qi].options[oi].text = e.target.value;
                              setQuestions(copy);
                            }}
                            placeholder={q.question_type === 'multiple_choice' ? `Pilihan ${['A', 'B', 'C', 'D'][oi] || oi + 1}` : `Opsi ${oi + 1}`}
                            className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                          />
                          {q.question_type === 'multiple_choice' && (
                            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs cursor-pointer">
                              <ImagePlus className="w-3.5 h-3.5 text-slate-600" />
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const url = await uploadQuizImage(file);
                                  if (url) {
                                    const copy = [...questions];
                                    copy[qi].options[oi].image_url = url;
                                    setQuestions(copy);
                                  }
                                }}
                              />
                            </label>
                          )}
                          {opt.image_url && <img src={opt.image_url} alt="Opsi" className="h-8 rounded border" />}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                <Plus className="w-4 h-4" /> Tambah Soal
              </button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Batal</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-primary text-white text-sm font-semibold">
                  {saving ? 'Menyimpan...' : 'Terbitkan Kuis'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODAL EDIT KUIS */}
      {editingQuiz && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleEditQuizSave} className="bg-surface rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-bold text-lg text-slate-900">Edit Kuis</h3>
              <button type="button" onClick={() => setEditingQuiz(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Judul Kuis</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Durasi (menit)</label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={editDuration}
                  onChange={(e) => setEditDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as 'published' | 'draft')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="published">Diterbitkan</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingQuiz(null)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Batal</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold">Simpan Perubahan</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL HASIL & KOREKSI URAIAN */}
      {gradingQuiz && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-surface rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-bold text-lg text-slate-900">Hasil & Penilaian: {gradingQuiz.title}</h2>
              <button type="button" onClick={() => setGradingQuiz(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            {attempts.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada siswa yang mengerjakan kuis ini.</p>
            ) : (
              <div className="space-y-3">
                {attempts.map((a) => {
                  const hasEssay = (a.quiz_answers || []).some(
                    (ans: any) => ans.quiz_questions?.question_type === 'short_answer'
                  );
                  return (
                    <div key={a.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm">{a.profiles?.full_name} (NISN: {a.profiles?.nisn || '-'})</div>
                        <div className="text-xs text-slate-500">
                          Percobaan ke-{a.attempt_number} •{' '}
                          {a.status === 'submitted' ? (
                            <span className="text-amber-600 font-bold">Menunggu Koreksi Uraian</span>
                          ) : (
                            <span>Sudah Dinilai • Nilai Akhir: <strong>{a.score ?? 0}</strong></span>
                          )}
                        </div>
                      </div>
                      {hasEssay && (
                        <button
                          onClick={() => {
                            setSelectedAttempt(a);
                            const init: Record<string, string> = {};
                            for (const ans of a.quiz_answers || []) {
                              if (ans.quiz_questions?.question_type === 'short_answer') {
                                init[ans.question_id] = String(ans.earned_points ?? 0);
                              }
                            }
                            setEssayScores(init);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold shrink-0"
                        >
                          Input Nilai Uraian
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {selectedAttempt && (
              <form onSubmit={handleSaveEssayGrades} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="font-bold text-sm text-slate-800">Koreksi Jawaban Uraian — {selectedAttempt.profiles?.full_name}</h3>
                {(selectedAttempt.quiz_answers || [])
                  .filter((ans: any) => ans.quiz_questions?.question_type === 'short_answer')
                  .map((ans: any) => (
                    <div key={ans.id} className="bg-white p-3 rounded-lg border space-y-2">
                      <div className="text-xs font-bold text-slate-700">{ans.quiz_questions?.question_text}</div>
                      <div className="text-sm text-slate-800 bg-slate-50 p-2 rounded whitespace-pre-line">
                        {ans.answer?.text || '(Tidak dijawab)'}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-600">Nilai Poin (Maks {ans.quiz_questions?.points}):</span>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const cur = Number(essayScores[ans.question_id] || 0);
                              setEssayScores((prev) => ({ ...prev, [ans.question_id]: String(Math.max(0, cur - 1)) }));
                            }}
                            className="w-8 h-8 rounded-lg border border-slate-300 bg-slate-50 font-bold text-base hover:bg-slate-100"
                          >
                            -
                          </button>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={essayScores[ans.question_id] ?? ''}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/[^0-9.]/g, '');
                              const maxPts = Number(ans.quiz_questions?.points || 100);
                              if (raw !== '' && Number(raw) > maxPts) return;
                              setEssayScores((prev) => ({ ...prev, [ans.question_id]: raw }));
                            }}
                            placeholder="0"
                            className="w-16 h-8 px-2 border border-slate-300 rounded-lg font-bold text-center text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const cur = Number(essayScores[ans.question_id] || 0);
                              const maxPts = Number(ans.quiz_questions?.points || 100);
                              setEssayScores((prev) => ({ ...prev, [ans.question_id]: String(Math.min(maxPts, cur + 1)) }));
                            }}
                            className="w-8 h-8 rounded-lg border border-slate-300 bg-slate-50 font-bold text-base hover:bg-slate-100"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                <button type="submit" className="px-4 py-2 rounded-xl bg-success text-white text-xs font-bold">
                  Simpan & Hitung Nilai Akhir
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
