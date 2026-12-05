import React, { useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Star } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { BadgeDefinition, Chapter, LearningMaterial, Quiz, Subchapter } from '../../types';

export function StudentAchievementsPage() {
  const { user } = useAuth();
  const [totalPoints, setTotalPoints] = useState(0);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [subchapters, setSubchapters] = useState<Subchapter[]>([]);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [completedMatIds, setCompletedMatIds] = useState<Set<string>>(new Set());
  const [quizBestScores, setQuizBestScores] = useState<Record<string, number>>({});
  const [badges, setBadges] = useState<BadgeDefinition[]>([]);
  const [earnedIds, setEarnedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: member } = await supabase
        .from('class_members')
        .select('class_id')
        .eq('student_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      const [ptsRes, allBdg, myBdg, progRes, attRes] = await Promise.all([
        supabase.from('student_points').select('points').eq('student_id', user.id),
        supabase.from('badge_definitions').select('*').eq('is_active', true),
        supabase.from('student_badges').select('badge_id').eq('student_id', user.id),
        supabase.from('material_progress').select('material_id').eq('student_id', user.id).eq('status', 'completed'),
        supabase.from('quiz_attempts').select('quiz_id, score, status').eq('student_id', user.id).in('status', ['submitted', 'graded']),
      ]);

      const ptsSum = (ptsRes.data || []).reduce((acc, r) => acc + (r.points || 0), 0);
      setTotalPoints(ptsSum);
      setBadges((allBdg.data as BadgeDefinition[]) || []);
      setEarnedIds(new Set((myBdg.data || []).map((b) => b.badge_id)));
      setCompletedMatIds(new Set((progRes.data || []).map((p) => p.material_id)));

      const bestMap: Record<string, number> = {};
      for (const a of attRes.data || []) {
        const cur = bestMap[a.quiz_id] ?? -1;
        const sc = a.status === 'graded' ? Number(a.score ?? 0) : 0;
        bestMap[a.quiz_id] = Math.max(cur, sc);
      }
      setQuizBestScores(bestMap);

      if (member?.class_id) {
        const [chRes, matRes, qRes] = await Promise.all([
          supabase.from('chapters').select('*').eq('class_id', member.class_id).order('order_number'),
          supabase.from('learning_materials').select('*').eq('class_id', member.class_id).eq('status', 'published'),
          supabase.from('quizzes').select('*').eq('class_id', member.class_id).eq('status', 'published'),
        ]);
        const chList = (chRes.data as Chapter[]) || [];
        setChapters(chList);
        setMaterials((matRes.data as LearningMaterial[]) || []);
        setQuizzes((qRes.data as Quiz[]) || []);

        if (chList.length > 0) {
          const { data: subData } = await supabase
            .from('subchapters')
            .select('*')
            .in('chapter_id', chList.map((c) => c.id))
            .order('order_number');
          setSubchapters((subData as Subchapter[]) || []);
        }
      }
    })();
  }, [user?.id]);

  const calcQuizPoints = (quizList: Quiz[]) => {
    let pts = 0;
    let doneCount = 0;
    for (const q of quizList) {
      if (q.id in quizBestScores) {
        doneCount += 1;
        pts += 10;
        if (quizBestScores[q.id] >= 80) pts += 20;
      }
    }
    return { pts, doneCount };
  };

  const completedMaterials = materials.filter((m) => completedMatIds.has(m.id));
  const hasEnvironmentBadge = completedMaterials.some((m) =>
    `${m.topic} ${m.title}`.toLowerCase().includes('lingkungan')
  );
  const hasCultureBadge = completedMaterials.some((m) =>
    /(budaya|keragaman|masyarakat|sosial)/i.test(`${m.topic} ${m.title}`)
  );

  return (
    <div className="space-y-6 pb-16 sm:pb-6">
      <div className="bg-gradient-to-r from-amber-400 to-yellow-500 rounded-3xl p-5 sm:p-6 text-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold">Pencapaian Belajarku</h1>
          <p className="text-xs sm:text-sm font-semibold text-amber-950">
            Rincian poin otomatis per Bab & Subbab (Materi + Kuis) serta koleksi lencanamu.
          </p>
        </div>
        <div className="bg-white/90 rounded-2xl px-5 py-3 text-center self-start sm:self-auto shrink-0">
          <Star className="w-6 h-6 text-amber-500 mx-auto" />
          <div className="text-2xl font-extrabold">{totalPoints}</div>
          <div className="text-xs font-bold">Total Poin</div>
        </div>
      </div>

      {/* Poin Per Bab & Subbab */}
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-primary" /> Poin Berdasarkan Bab & Subbab
        </h2>
        {chapters.length === 0 ? (
          <div className="bg-surface p-6 rounded-2xl border border-slate-200 text-sm text-slate-500">
            Belum ada bab materi di kelasmu.
          </div>
        ) : (
          <div className="space-y-3">
            {chapters.map((ch) => {
              const chMats = materials.filter((m) => m.chapter_id === ch.id);
              const chDone = chMats.filter((m) => completedMatIds.has(m.id)).length;
              const chQuizzes = quizzes.filter((q) => q.chapter_id === ch.id);
              const chQuizStats = calcQuizPoints(chQuizzes);
              const chMatPoints = chDone * 10 + (chMats.length > 0 && chDone === chMats.length ? 30 : 0);
              const chTotalPoints = chMatPoints + chQuizStats.pts;
              const chSubs = subchapters.filter((s) => s.chapter_id === ch.id);

              return (
                <div key={ch.id} className="bg-surface p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-slate-900 break-words">{ch.title}</h3>
                      <p className="text-xs text-slate-500">
                        {chDone}/{chMats.length} materi selesai • {chQuizStats.doneCount}/{chQuizzes.length} kuis dikerjakan
                      </p>
                    </div>
                    <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold shrink-0">
                      {chTotalPoints} Poin
                    </span>
                  </div>

                  {chSubs.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                      {chSubs.map((sub) => {
                        const subMats = materials.filter((m) => m.subchapter_id === sub.id);
                        const subDone = subMats.filter((m) => completedMatIds.has(m.id)).length;
                        const subQuizzes = quizzes.filter((q) => q.subchapter_id === sub.id);
                        const subQuizStats = calcQuizPoints(subQuizzes);
                        const subPts = subDone * 10 + subQuizStats.pts;
                        const allDone =
                          (subMats.length > 0 || subQuizzes.length > 0) &&
                          subDone === subMats.length &&
                          subQuizStats.doneCount === subQuizzes.length;

                        return (
                          <div
                            key={sub.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-start gap-2 min-w-0 flex-1">
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 mt-0.5 ${allDone ? 'text-success' : 'text-slate-300'}`}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-700 break-words">{sub.title}</div>
                                <div className="text-[11px] text-slate-400">
                                  {subDone}/{subMats.length} materi • {subQuizStats.doneCount}/{subQuizzes.length} kuis
                                </div>
                              </div>
                            </div>
                            <span className="text-xs font-extrabold text-primary shrink-0">{subPts} Poin</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Koleksi Badge */}
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">Koleksi Badge</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((b) => {
            const hasHighQuiz = Object.values(quizBestScores).some((s) => s >= 80);
            const earned =
              earnedIds.has(b.id) ||
              (b.badge_name === 'Penjelajah Cilik' && completedMatIds.size >= 1) ||
              (b.badge_name === 'Rajin Membaca' && completedMatIds.size >= 3) ||
              (b.badge_name === 'Pintar Menjawab' && hasHighQuiz) ||
              (b.badge_name === 'Peduli Lingkungan' && hasEnvironmentBadge) ||
              (b.badge_name === 'Sahabat Budaya' && hasCultureBadge) ||
              (b.badge_name === 'Bintang Kelas' && totalPoints >= 100);
            return (
              <div
                key={b.id}
                className={`p-5 rounded-2xl border transition ${
                  earned ? 'bg-surface border-amber-300 shadow-sm' : 'bg-slate-100 border-slate-200 opacity-65'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      earned ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900">{b.badge_name}</h3>
                    <span className="text-xs font-bold text-slate-500">
                      {earned ? 'Sudah Diraih!' : 'Belum Diraih'}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-slate-600">{b.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
