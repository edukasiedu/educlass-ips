import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Hourglass,
  LayoutGrid,
  Send,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { CbtHeader } from '../../components/cbt/CbtHeader';
import { CbtNavigationPanel } from '../../components/cbt/CbtNavigationPanel';
import { CbtConfirmModal } from '../../components/cbt/CbtConfirmModal';
import { Quiz, StudentQuizQuestion } from '../../types';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const TYPE_LABEL: Record<string, string> = {
  multiple_choice: 'Pilihan Ganda',
  multiple_select: 'Pilihan Ganda Kompleks',
  true_false: 'Benar / Salah',
  short_answer: 'Uraian / Isian',
};

export function StudentQuizPlayPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { showAlert, confirmAction } = useToast();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<StudentQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [savedNotice, setSavedNotice] = useState(false);

  const [showDrawer, setShowDrawer] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [result, setResult] = useState<{ score: number; status: string; has_essay: boolean } | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!id || startedRef.current) return;
    startedRef.current = true;

    (async () => {
      const { data: qData } = await supabase.from('quizzes').select('*').eq('id', id).single();
      if (!qData) {
        setError('Kuis tidak ditemukan.');
        return;
      }
      setQuiz(qData as Quiz);

      const { data: qsData, error: qsErr } = await supabase.rpc('get_quiz_questions_for_student', {
        p_quiz_id: id,
      });
      if (qsErr) {
        setError('Gagal memuat soal kuis.');
        return;
      }

      const rawQs = (qsData as StudentQuizQuestion[]) || [];
      const shuffledQs = shuffleArray(rawQs).map((q) => ({
        ...q,
        options: q.question_type === 'multiple_choice' ? shuffleArray(q.options) : q.options,
      }));
      setQuestions(shuffledQs);

      const { data: attId, error: attErr } = await supabase.rpc('start_quiz_attempt', {
        p_quiz_id: id,
      });
      if (attErr || !attId) {
        setError(attErr?.message || 'Tidak dapat memulai kuis.');
        return;
      }
      const resolvedAttemptId = attId as string;
      setAttemptId(resolvedAttemptId);
      setSecondsLeft((qData.duration_minutes || 15) * 60);

      // Pulihkan jawaban sementara dari localStorage jika ada
      const draft = localStorage.getItem(`cbt_draft_${resolvedAttemptId}`);
      if (draft) {
        try {
          setAnswers(JSON.parse(draft));
        } catch {
          // ignore
        }
      }
    })();
  }, [id]);

  useEffect(() => {
    if (!attemptId || result || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitNow();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [attemptId, result]);

  const updateAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: value };
      if (attemptId) {
        localStorage.setItem(`cbt_draft_${attemptId}`, JSON.stringify(next));
      }
      return next;
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1500);
  };

  const toggleFlag = (questionId: string) => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const submitNow = async () => {
    if (!attemptId || submitting || result) return;
    setSubmitting(true);
    const { data, error: subErr } = await supabase.rpc('submit_quiz_attempt', {
      p_attempt_id: attemptId,
      p_answers: answers,
    });
    setSubmitting(false);
    setShowFinishModal(false);
    if (subErr) {
      showAlert('Gagal mengirim jawaban ujian.', 'error');
      return;
    }
    localStorage.removeItem(`cbt_draft_${attemptId}`);
    showAlert('Jawaban ujian berhasil dikirim!', 'success');
    setResult(data);
  };

  const handleExitExam = async () => {
    if (
      await confirmAction({
        title: 'Keluar dari Ruang Ujian',
        message: 'Apakah Anda yakin ingin keluar? Jawaban sementaramu tetap tersimpan selama batas waktu belum habis.',
        confirmText: 'Ya, Keluar',
        danger: true,
      })
    ) {
      navigate('/siswa/kuis');
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-4 shadow-sm">
          <p className="text-red-600 font-bold">{error}</p>
          <Link to="/siswa/kuis" className="inline-block px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-sm">
            Kembali ke Daftar Kuis
          </Link>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center space-y-5">
          {result.has_essay ? (
            <>
              <Hourglass className="w-14 h-14 text-amber-500 mx-auto" />
              <h1 className="text-2xl font-bold text-slate-900">Ujian Selesai & Terkirim</h1>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold">
                Kuis ini memuat soal uraian. Nilai akhir Anda sedang menunggu koreksi dari Bapak/Ibu Guru.
              </div>
            </>
          ) : (
            <>
              <Award className="w-14 h-14 text-amber-400 mx-auto" />
              <h1 className="text-2xl font-bold text-slate-900">Ujian Selesai!</h1>
              <div className="text-5xl font-extrabold text-primary">{result.score}</div>
              <p className="text-slate-600 text-sm font-semibold">
                {result.score >= 75 ? 'Selamat! Anda telah memenuhi KKM (75).' : 'Tetap semangat! Anda masih bisa mengulang jika sisa percobaan tersedia.'}
              </p>
            </>
          )}
          <Link
            to="/siswa/kuis"
            className="inline-block px-6 py-3 rounded-xl bg-primary text-white font-bold text-sm hover:bg-blue-700"
          >
            Kembali ke Daftar Kuis
          </Link>
        </div>
      </div>
    );
  }

  if (!quiz || !attemptId || questions.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">Menyiapkan ruang ujian CBT...</p>
        </div>
      </div>
    );
  }

  const q = questions[currentIdx];
  const answeredCount = questions.filter((item) => Boolean(answers[item.id]?.trim())).length;
  const isFlagged = flaggedIds.has(q.id);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CbtHeader
        quizTitle={quiz.title}
        subjectName="IPS SMP"
        studentName={profile?.full_name || 'Peserta'}
        isOnline={isOnline}
        secondsLeft={secondsLeft}
        onExitClick={handleExitExam}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-6">
        {/* Tombol buka Drawer Navigasi Soal pada Tablet & Smartphone */}
        <div className="lg:hidden mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowDrawer(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-800 shadow-2xs"
          >
            <LayoutGrid className="w-4 h-4 text-primary" />
            Daftar Soal ({answeredCount}/{questions.length})
          </button>

          <button
            type="button"
            onClick={() => setShowFinishModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold shadow-2xs"
          >
            <Send className="w-4 h-4" /> Selesai
          </button>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Kolom Utama: Area Soal */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-blue-50 text-primary text-xs font-bold">
                  Soal {currentIdx + 1} dari {questions.length}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                  {TYPE_LABEL[q.question_type] || 'Soal'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                {savedNotice && <span className="text-emerald-600 font-semibold">Jawaban tersimpan</span>}
                <span className="text-slate-400 font-semibold">Bobot: {q.points}</span>
              </div>
            </div>

            {/* Pertanyaan */}
            <div className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed whitespace-pre-line">
              {q.question_text}
            </div>

            {q.image_url && (
              <img src={q.image_url} alt="Media Soal" className="max-h-72 rounded-xl border border-slate-200" />
            )}

            {/* Pilihan / Input Jawaban */}
            {q.question_type === 'short_answer' ? (
              <textarea
                rows={5}
                value={answers[q.id] || ''}
                onChange={(e) => updateAnswer(q.id, e.target.value)}
                placeholder="Ketik jawaban Anda di sini..."
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary text-sm sm:text-base"
              />
            ) : (
              <div className="space-y-3">
                {q.options.map((opt, oi) => {
                  const selected = answers[q.id] === opt.id;
                  const letter = ['A', 'B', 'C', 'D'][oi];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateAnswer(q.id, opt.id)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-primary bg-blue-50/80 text-slate-900 ring-2 ring-blue-200'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            selected ? 'border-primary bg-primary' : 'border-slate-300'
                          }`}
                        >
                          {selected && <span className="w-2 h-2 rounded-full bg-white" />}
                        </span>
                        {opt.option_image && (
                          <img src={opt.option_image} alt="Opsi" className="h-14 w-14 object-cover rounded-lg border shrink-0" />
                        )}
                        <span className="text-sm sm:text-base font-medium break-words">
                          {q.question_type === 'multiple_choice' && letter ? `${letter}. ` : ''}
                          {opt.option_text}
                        </span>
                      </div>
                      {selected && <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Tombol Navigasi Bawah (Ramah Sentuhan) */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" /> Sebelumnya
              </button>

              <button
                type="button"
                onClick={() => toggleFlag(q.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition ${
                  isFlagged
                    ? 'bg-amber-100 border-amber-300 text-amber-800'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Flag className="w-4 h-4" />
                {isFlagged ? 'Ditandai' : 'Tandai Tinjau'}
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-blue-700"
                >
                  Berikutnya <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowFinishModal(true)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700"
                >
                  <Send className="w-4 h-4" /> Selesaikan Ujian
                </button>
              )}
            </div>
          </div>

          {/* Sidebar Kanan Desktop */}
          <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20">
            <CbtNavigationPanel
              questions={questions}
              currentIdx={currentIdx}
              answers={answers}
              flaggedIds={flaggedIds}
              onSelectQuestion={(idx) => setCurrentIdx(idx)}
              onFinishClick={() => setShowFinishModal(true)}
            />
          </aside>
        </div>
      </main>

      {/* Drawer / Bottom Sheet Navigasi Soal untuk Tablet & Smartphone */}
      {showDrawer && (
        <div className="fixed inset-0 bg-slate-900/50 z-[100] lg:hidden flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="font-bold text-slate-900">Daftar Nomor Soal</span>
              <button onClick={() => setShowDrawer(false)} className="p-1.5 rounded-lg bg-slate-100">
                <X className="w-5 h-5 text-slate-600" />
              </button>
            </div>
            <CbtNavigationPanel
              questions={questions}
              currentIdx={currentIdx}
              answers={answers}
              flaggedIds={flaggedIds}
              onSelectQuestion={(idx) => {
                setCurrentIdx(idx);
                setShowDrawer(false);
              }}
              onFinishClick={() => {
                setShowDrawer(false);
                setShowFinishModal(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Selesaikan Ujian */}
      {showFinishModal && (
        <CbtConfirmModal
          total={questions.length}
          answered={answeredCount}
          unanswered={questions.length - answeredCount}
          flagged={flaggedIds.size}
          submitting={submitting}
          onCancel={() => setShowFinishModal(false)}
          onConfirm={submitNow}
        />
      )}
    </div>
  );
}
