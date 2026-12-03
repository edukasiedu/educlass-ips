import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ExternalLink, FileText, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { LearningMaterial } from '../../types';

export function StudentMaterialDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [material, setMaterial] = useState<LearningMaterial | null>(null);
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!id || !user) return;
    (async () => {
      const [matRes, progRes] = await Promise.all([
        supabase.from('learning_materials').select('*').eq('id', id).single(),
        supabase
          .from('material_progress')
          .select('status')
          .eq('student_id', user.id)
          .eq('material_id', id)
          .maybeSingle(),
      ]);
      setMaterial((matRes.data as LearningMaterial) || null);
      setCompleted(progRes.data?.status === 'completed');
    })();
  }, [id, user?.id]);

  const handleComplete = async () => {
    if (!id) return;
    setSaving(true);
    const { error } = await supabase.rpc('complete_material', { p_material_id: id });
    setSaving(false);
    if (!error) {
      setCompleted(true);
      setMessage('Hebat! Materi selesai dipelajari dan kamu mendapatkan poin belajar.');
    }
  };

  if (!material) {
    return <div className="py-10 text-center text-slate-500">Memuat materi...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/siswa/materi" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
        <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Materi
      </Link>

      <article className="bg-surface rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="space-y-2">
          <span className="px-3 py-1 rounded-full bg-blue-50 text-primary text-xs font-extrabold">
            {material.topic}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{material.title}</h1>
        </div>

        {material.objectives && material.objectives.length > 0 && (
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-100 space-y-2">
            <h2 className="font-extrabold text-sm text-sky-900">Tujuan Pembelajaran:</h2>
            <ul className="list-disc list-inside text-sm text-sky-800 space-y-1">
              {material.objectives.map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="prose max-w-none text-slate-700 leading-relaxed whitespace-pre-line text-base">
          {material.content?.body || ''}
        </div>

        {material.pdf_url && (
          <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-3">
            <div>
              <div className="font-extrabold text-sm text-blue-900">Dokumen Materi (PDF)</div>
              <div className="text-xs text-blue-700">Buka atau unduh bacaan tambahan dari guru</div>
            </div>
            <a
              href={material.pdf_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-blue-700"
            >
              <FileText className="w-4 h-4" /> Buka PDF
            </a>
          </div>
        )}

        {material.video_url && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
            <div>
              <div className="font-extrabold text-sm text-amber-900">Video Pembelajaran</div>
              <div className="text-xs text-amber-700">Tonton video pendukung dari guru</div>
            </div>
            <a
              href={material.video_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white text-sm font-extrabold hover:bg-amber-600"
            >
              Tonton Video <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}

        {material.summary && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <h2 className="font-extrabold text-sm text-slate-900">Rangkuman</h2>
            <p className="text-sm text-slate-600">{material.summary}</p>
          </div>
        )}

        {message && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-sm flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-success shrink-0" />
            {message}
          </div>
        )}

        <div className="pt-2">
          {completed ? (
            <div className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-100 text-emerald-800 font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5" /> Materi Sudah Selesai Dipelajari
            </div>
          ) : (
            <button
              onClick={handleComplete}
              disabled={saving}
              className="px-6 py-3.5 rounded-2xl bg-success text-white font-extrabold hover:bg-emerald-600 transition"
            >
              {saving ? 'Menyimpan...' : 'Tandai Materi Selesai (+10 Poin)'}
            </button>
          )}
        </div>
      </article>
    </div>
  );
}
