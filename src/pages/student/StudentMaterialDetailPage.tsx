import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, PlayCircle, Sparkles, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { FlipbookPdfModal } from '../../components/materials/FlipbookPdfModal';
import { LearningMaterial } from '../../types';

function getEmbedVideoUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.hostname.includes('youtube.com')) {
      const v = url.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}?autoplay=1`;
      if (url.pathname.includes('/shorts/')) {
        const id = url.pathname.split('/shorts/')[1]?.split('/')[0];
        if (id) return `https://www.youtube.com/embed/${id}?autoplay=1`;
      }
      if (url.pathname.includes('/embed/')) return rawUrl;
    }
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '');
      if (id) return `https://www.youtube.com/embed/${id}?autoplay=1`;
    }
  } catch {
    return null;
  }
  return null;
}

export function StudentMaterialDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showAlert } = useToast();
  const [material, setMaterial] = useState<LearningMaterial | null>(null);
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showFlipbook, setShowFlipbook] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);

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
    if (error) {
      showAlert('Gagal menyimpan progres materi.', 'error');
      return;
    }
    setCompleted(true);
    showAlert('Hebat! Materi selesai dipelajari (+10 Poin).', 'success');
  };

  if (!material) {
    return <div className="py-10 text-center text-slate-500">Memuat materi...</div>;
  }

  const embedUrl = material.video_url ? getEmbedVideoUrl(material.video_url) : null;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16 sm:pb-6">
      <Link to="/siswa/materi" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
        <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Materi
      </Link>

      <article className="bg-surface rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="space-y-2">
          <span className="inline-block px-3 py-1.5 rounded-xl bg-blue-50 text-primary text-xs font-extrabold leading-snug">
            {material.topic}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{material.title}</h1>
        </div>

        {material.objectives && material.objectives.length > 0 && (
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-100 space-y-2">
            <h2 className="font-extrabold text-sm text-sky-900">Tujuan Pembelajaran:</h2>
            <ul className="space-y-1.5 text-sm text-sky-800">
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
          <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-extrabold text-sm text-blue-900">Buku / Modul Materi (PDF)</div>
              <div className="text-xs text-blue-700">Baca materi dalam tampilan buku interaktif (Flipbook)</div>
            </div>
            <button
              type="button"
              onClick={() => setShowFlipbook(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-blue-700 shrink-0"
            >
              <BookOpen className="w-4 h-4" /> Buka Flipbook
            </button>
          </div>
        )}

        {material.video_url && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-extrabold text-sm text-amber-900">Video Pembelajaran</div>
              <div className="text-xs text-amber-700">Tonton video materi langsung di pop-up pemutar</div>
            </div>
            <button
              type="button"
              onClick={() => setShowVideoModal(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-extrabold hover:bg-amber-600 shrink-0"
            >
              <PlayCircle className="w-4 h-4" /> Tonton Video
            </button>
          </div>
        )}

        {material.summary && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <h2 className="font-extrabold text-sm text-slate-900">Rangkuman</h2>
            <p className="text-sm text-slate-600">{material.summary}</p>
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
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-success text-white font-extrabold hover:bg-emerald-600 transition"
            >
              <Sparkles className="w-5 h-5" />
              {saving ? 'Menyimpan...' : 'Tandai Materi Selesai (+10 Poin)'}
            </button>
          )}
        </div>
      </article>

      {/* Pop-up Flipbook PDF */}
      {showFlipbook && material.pdf_url && (
        <FlipbookPdfModal
          pdfUrl={material.pdf_url}
          title={material.title}
          onClose={() => setShowFlipbook(false)}
        />
      )}

      {/* Pop-up Video Player */}
      {showVideoModal && material.video_url && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-[120] flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-700">
            <div className="px-4 py-3 flex items-center justify-between text-white border-b border-slate-700">
              <span className="font-bold text-sm truncate">Video: {material.title}</span>
              <button
                onClick={() => setShowVideoModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-black flex items-center justify-center">
              {embedUrl ? (
                <iframe
                  src={embedUrl}
                  title={material.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              ) : (
                <div className="text-center text-white p-6 space-y-3">
                  <p className="text-sm text-slate-300">Video eksternal siap diputar di tautan berikut:</p>
                  <a
                    href={material.video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block px-5 py-2.5 rounded-xl bg-amber-500 text-white font-bold text-sm"
                  >
                    Buka Pemutar Video
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
