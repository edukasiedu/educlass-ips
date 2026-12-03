import React, { useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Star } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { BadgeDefinition, Chapter, LearningMaterial, Subchapter } from '../../types';

export function StudentAchievementsPage() {
  const { user } = useAuth();
  const [totalPoints, setTotalPoints] = useState(0);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [subchapters, setSubchapters] = useState<Subchapter[]>([]);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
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

      const [ptsRes, allBdg, myBdg, progRes] = await Promise.all([
        supabase.from('student_points').select('points').eq('student_id', user.id),
        supabase.from('badge_definitions').select('*').eq('is_active', true),
        supabase.from('student_badges').select('badge_id').eq('student_id', user.id),
        supabase.from('material_progress').select('material_id').eq('student_id', user.id).eq('status', 'completed'),
      ]);

      setTotalPoints((ptsRes.data || []).reduce((acc, r) => acc + (r.points || 0), 0));
      setBadges((allBdg.data as BadgeDefinition[]) || []);
      setEarnedIds(new Set((myBdg.data || []).map((b) => b.badge_id)));
      setCompletedIds(new Set((progRes.data || []).map((p) => p.material_id)));

      if (member?.class_id) {
        const [chRes, matRes] = await Promise.all([
          supabase.from('chapters').select('*').eq('class_id', member.class_id).order('order_number'),
          supabase.from('learning_materials').select('*').eq('class_id', member.class_id).eq('status', 'published'),
        ]);
        const chList = (chRes.data as Chapter[]) || [];
        setChapters(chList);
        setMaterials((matRes.data as LearningMaterial[]) || []);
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

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-amber-400 to-yellow-500 rounded-3xl p-6 text-slate-900 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-2xl font-extrabold">Pencapaian Belajarku</h1>
          <p className="text-sm font-semibold text-amber-950">
            Rincian poin per Bab & Subbab serta koleksi lencana belajarmu!
          </p>
        </div>
        <div className="bg-white/85 rounded-2xl px-5 py-3 text-center">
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
              const chDone = chMats.filter((m) => completedIds.has(m.id)).length;
              const chPoints = chDone * 10 + (chMats.length > 0 && chDone === chMats.length ? 30 : 0);
              const chSubs = subchapters.filter((s) => s.chapter_id === ch.id);

              return (
                <div key={ch.id} className="bg-surface p-5 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-900">{ch.title}</h3>
                      <p className="text-xs text-slate-500">
                        {chDone}/{chMats.length} materi selesai
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                      {chPoints} Poin
                    </span>
                  </div>

                  {chSubs.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      {chSubs.map((sub) => {
                        const subMats = materials.filter((m) => m.subchapter_id === sub.id);
                        const subDone = subMats.filter((m) => completedIds.has(m.id)).length;
                        const subPts = subDone * 10;
                        return (
                          <div key={sub.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${
                                  subMats.length > 0 && subDone === subMats.length ? 'text-success' : 'text-slate-300'
                                }`}
                              />
                              <span className="text-xs font-bold text-slate-700">{sub.title}</span>
                            </div>
                            <span className="text-xs font-extrabold text-primary">{subPts} Poin</span>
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
            const earned = earnedIds.has(b.id);
            return (
              <div
                key={b.id}
                className={`p-5 rounded-2xl border transition ${
                  earned ? 'bg-surface border-amber-300 shadow-sm' : 'bg-slate-100 border-slate-200 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center ${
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
