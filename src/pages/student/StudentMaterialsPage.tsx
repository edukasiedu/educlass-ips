import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { LearningMaterial } from '../../types';

export function StudentMaterialsPage() {
  const { user } = useAuth();
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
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
        const [matRes, progRes] = await Promise.all([
          supabase
            .from('learning_materials')
            .select('*')
            .eq('class_id', member.class_id)
            .eq('status', 'published')
            .order('created_at', { ascending: true }),
          supabase
            .from('material_progress')
            .select('material_id')
            .eq('student_id', user.id)
            .eq('status', 'completed'),
        ]);
        setMaterials((matRes.data as LearningMaterial[]) || []);
        setCompletedIds(new Set((progRes.data || []).map((p) => p.material_id)));
      }
      setLoading(false);
    })();
  }, [user?.id]);

  if (loading) return <div className="py-10 text-center text-slate-500">Memuat daftar materi...</div>;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-slate-900">Materi Pembelajaran IPS</h1>
      {materials.length === 0 ? (
        <div className="bg-surface p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
          Belum ada materi yang diterbitkan oleh guru.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {materials.map((m) => {
            const done = completedIds.has(m.id);
            return (
              <Link
                key={m.id}
                to={`/siswa/materi/${m.id}`}
                className="bg-surface p-5 rounded-2xl border border-slate-200 hover:border-primary hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-blue-50 text-primary text-xs font-extrabold leading-snug">
                      {m.topic}
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-success shrink-0 pt-0.5">
                        <CheckCircle2 className="w-4 h-4" /> Selesai
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-extrabold text-slate-900">{m.title}</h2>
                  {m.summary && <p className="text-sm text-slate-600 line-clamp-2">{m.summary}</p>}
                </div>
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-primary">
                  <BookOpen className="w-4 h-4" /> Baca Materi
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
