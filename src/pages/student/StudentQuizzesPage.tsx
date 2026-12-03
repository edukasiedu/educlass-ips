import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Clock, PlayCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Quiz } from '../../types';

export function StudentQuizzesPage() {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<Record<string, { bestScore: number; count: number; pending: boolean }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: member } = await supabase
        .from('class_members')
        .select('class_id')
        .eq('student_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (member?.class_id) {
        const [qRes, aRes] = await Promise.all([
          supabase
            .from('quizzes')
            .select('*')
            .eq('class_id', member.class_id)
            .eq('status', 'published')
            .order('created_at', { ascending: false }),
          supabase
            .from('quiz_attempts')
            .select('quiz_id, score, status')
            .eq('student_id', user.id)
            .in('status', ['submitted', 'graded']),
        ]);
        setQuizzes((qRes.data as Quiz[]) || []);
        const map: Record<string, { bestScore: number; count: number; pending: boolean }> = {};
        for (const a of aRes.data || []) {
          const prev = map[a.quiz_id] || { bestScore: 0, count: 0, pending: false };
          map[a.quiz_id] = {
            bestScore: a.status === 'graded' ? Math.max(prev.bestScore, Number(a.score ?? 0)) : prev.bestScore,
            count: prev.count + 1,
            pending: prev.pending || a.status === 'submitted',
          };
        }
        setAttempts(map);
      }
      setLoading(false);
    })();
  }, [user?.id]);

  if (loading) return <div className="py-10 text-center text-slate-500">Memuat kuis...</div>;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-slate-900">Latihan & Kuis IPS</h1>
      {quizzes.length === 0 ? (
        <div className="bg-surface p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
          Belum ada kuis tersedia untuk kelasmu.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {quizzes.map((q) => {
            const stat = attempts[q.id];
            const remaining = q.max_attempts - (stat?.count ?? 0);
            return (
              <div
                key={q.id}
                className="bg-surface p-5 rounded-2xl border border-slate-200 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600">
                      <ClipboardList className="w-4 h-4" /> {q.duration_minutes} Menit
                    </span>
                    {stat?.pending ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                        <Clock className="w-3 h-3" /> Menunggu Koreksi Guru
                      </span>
                    ) : stat && stat.count > 0 ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-extrabold">
                        Nilai Terbaik: {stat.bestScore}
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-extrabold">
                        Kuis Baru
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-extrabold text-slate-900">{q.title}</h2>
                  <p className="text-xs text-slate-500">
                    Sisa percobaan: {Math.max(0, remaining)} dari {q.max_attempts} (KKM {q.passing_score})
                  </p>
                </div>

                {remaining > 0 ? (
                  <Link
                    to={`/siswa/kuis/${q.id}`}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-blue-700 transition"
                  >
                    <PlayCircle className="w-4 h-4" /> Mulai Kuis CBT
                  </Link>
                ) : (
                  <button
                    disabled
                    className="py-2.5 px-4 rounded-xl bg-slate-100 text-slate-400 text-sm font-extrabold cursor-not-allowed"
                  >
                    Batas Percobaan Tercapai
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
