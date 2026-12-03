import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, CheckCircle2, ChevronLeft, ChevronRight, Clock, Hourglass, Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';
import { Quiz, StudentQuizQuestion } from '../../types';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function StudentQuizPlayPage() {
  const { id } = useParams<{ id: string }>();
  const { showAlert, confirmAction } = useToast();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<StudentQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<{ score: number; status: string; has_essay: boolean } | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const startedRef = useRef(false);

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

      // Acak urutan soal dan acak urutan opsi pilihan ganda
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
      setAttemptId(attId as string);
      setSecondsLeft((qData.duration_minutes || 15) * 60);
    })();
  }, [id]);

  useEffect(() => {
    if (!attemptId || result || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitNow(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [attemptId, result]);

  const submitNow = async (auto = false) => {
    if (!attemptId || submitting || result) return;
    if (!auto && !(await confirmAction({ title: 'Kirim Jawaban Kuis', message: 'Yakin ingin mengakhiri kuis dan mengirim semua jawabanmu?', confirmText: 'Ya, Kirim Sekarang' }))) {
      return;
    }
    setSubmitting(true);
    const { data, error: subErr } = await supabase.rpc('submit_quiz_attempt', {
      p_attempt_id: attemptId,
      p_answers: answers,
    });
    setSubmitting(false);
    if (subErr) {
      showAlert('Gagal mengirim jawaban kuis.', 'error');
      return;
    }
    showAlert('Jawaban kuis berhasil dikirim!', 'success');
    setResult(data);
  };

  if (error) {
    return (
      <div className="max-w-lg mx-auto bg-surface rounded-2xl p-6 border border-slate-200 text-center space-y-4">
        <p className="text-red-600 font-bold">{error}</p>
        <Link to="/siswa/kuis" className="inline-block px-5 py-2.5 rounded-xl bg-primary text-white font-bold">
          Kembali ke Daftar Kuis
        </Link>
      </div>
    );
  }

  if (result) {
    return (
      <div className="max-w-lg mx-auto bg-surface rounded-3xl p-8 border border-slate-200 shadow-sm text-center space-y-5">
        {result.has_essay ? (
          <>
            <Hourglass className="w-14 h-14 text-amber-500 mx-auto" />
            <h1 className="text-2xl font-extrabold text-slate-900">Jawaban Terkirim!</h1>
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-bold">
              Kuis ini memuat soal uraian. Nilai akhirmu sedang menunggu koreksi dari Bapak/Ibu Guru.
            </div>
          </>
        ) : (
          <>
            <Award className="w-14 h-14 text-accent mx-auto" />
            <h1 className="text-2xl font-extrabold text-slate-900">Kuis Selesai!</h1>
            <div className="text-5xl font-extrabold text-primary">{result.score}</div>
            <p className="text-slate-600 font-semibold">
              {result.score >= 75 ? 'Hebat! Kamu sudah mencapai KKM (75).' : 'Tetap semangat! Kamu bisa mencoba remidi lagi.'}
            </p>
          </>
        )}
        <Link
          to="/siswa/kuis"
          className="inline-block px-6 py-3 rounded-xl bg-primary text-white font-extrabold hover:bg-blue-700"
        >
          Kembali ke Daftar Kuis
        </Link>
      </div>
    );
  }

  if (!quiz || !attemptId || questions.length === 0) {
    return <div className="py-10 text-center text-slate-500 font-bold">Menyiapkan ruang ujian CBT...</div>;
  }

  const q = questions[currentIdx];
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const answeredCount = questions.filter((item) => Boolean(answers[item.id]?.trim())).length;

  return (
    <div className="space-y-5">
      {/* Header CBT */}
      <div className="bg-surface rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div>
          <span className="text-xs font-extrabold text-primary uppercase">Mode Ujian CBT</span>
          <h1 className="font-extrabold text-lg text-slate-900">{quiz.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-slate-500">
            Terjawab: {answeredCount}/{questions.length}
          </span>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 text-amber-800 font-extrabold text-sm">
            <Clock className="w-4 h-4" />
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Grid CBT: Soal (Kiri) + Navigasi Nomor (Kanan) */}
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 bg-surface rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="px-3 py-1 rounded-full bg-blue-50 text-primary text-xs font-extrabold">
              Soal {currentIdx + 1} dari {questions.length}
            </span>
            <span className="text-xs font-bold text-slate-400">Bobot: {q.points}</span>
          </div>

          <div className="text-base sm:text-lg font-extrabold text-slate-900 leading-relaxed">
            {q.question_text}
          </div>

          {q.image_url && (
            <img src={q.image_url} alt="Gambar Soal" className="max-h-64 rounded-xl border border-slate-200" />
          )}

          {q.question_type === 'short_answer' ? (
            <textarea
              rows={5}
              value={answers[q.id] || ''}
              onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
              placeholder="Tulis jawaban uraianmu dengan jelas di sini..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
            />
          ) : (
            <div className="space-y-2.5">
              {q.options.map((opt, oi) => {
                const selected = answers[q.id] === opt.id;
                const letter = ['A', 'B', 'C', 'D'][oi];
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border font-bold transition flex items-center justify-between gap-3 ${
                      selected
                        ? 'border-primary bg-blue-50 text-primary ring-2 ring-blue-200'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {opt.option_image && (
                        <img src={opt.option_image} alt="Opsi" className="h-14 w-14 object-cover rounded-lg border" />
                      )}
                      <span>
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

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Sebelumnya
            </button>

            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-primary text-white text-sm font-bold hover:bg-blue-700"
              >
                Selanjutnya <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => submitNow(false)}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-success text-white text-sm font-extrabold hover:bg-emerald-600"
              >
                <Send className="w-4 h-4" /> Selesai & Kirim
              </button>
            )}
          </div>
        </div>

        {/* Panel Navigasi Nomor CBT */}
        <div className="bg-surface rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-extrabold text-sm text-slate-800">Navigasi Nomor Soal</h2>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((item, idx) => {
              const isCurrent = idx === currentIdx;
              const isAnswered = Boolean(answers[item.id]?.trim());
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-10 rounded-xl font-extrabold text-sm transition ${
                    isCurrent
                      ? 'bg-primary text-white ring-2 ring-blue-300'
                      : isAnswered
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="text-xs text-slate-500 space-y-1 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-primary inline-block" /> Sedang dibuka
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-emerald-200 inline-block" /> Sudah dijawab
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-slate-200 inline-block" /> Belum dijawab
            </div>
          </div>
          <button
            type="button"
            onClick={() => submitNow(false)}
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-success text-white font-extrabold text-sm hover:bg-emerald-600"
          >
            {submitting ? 'Mengirim...' : 'Kumpulkan Kuis'}
          </button>
        </div>
      </div>
    </div>
  );
}
