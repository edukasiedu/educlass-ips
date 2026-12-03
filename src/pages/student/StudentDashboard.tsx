import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, ClipboardList, KeyRound, Megaphone, Sparkles, Star } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Announcement, ClassRoom, LearningMaterial, Quiz } from '../../types';

export function StudentDashboard() {
  const { user, profile } = useAuth();
  const [myClass, setMyClass] = useState<ClassRoom | null>(null);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [totalPoints, setTotalPoints] = useState(0);
  const [badgeCount, setBadgeCount] = useState(0);
  const [joinCode, setJoinCode] = useState('');
  const [joinMsg, setJoinMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);

    // Proses pending_class_code jika ada setelah verifikasi email
    const pending = localStorage.getItem('pending_class_code');
    if (pending) {
      await supabase.rpc('join_class_with_code', { p_plain_code: pending });
      localStorage.removeItem('pending_class_code');
    }

    const { data: memberData } = await supabase
      .from('class_members')
      .select('class_id, classes(*)')
      .eq('student_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    const cls = (memberData?.classes as unknown as ClassRoom) || null;
    setMyClass(cls);

    if (cls) {
      const [matRes, progRes, quizRes, annRes] = await Promise.all([
        supabase
          .from('learning_materials')
          .select('*')
          .eq('class_id', cls.id)
          .eq('status', 'published')
          .order('created_at', { ascending: true }),
        supabase
          .from('material_progress')
          .select('material_id')
          .eq('student_id', user.id)
          .eq('status', 'completed'),
        supabase
          .from('quizzes')
          .select('*')
          .eq('class_id', cls.id)
          .eq('status', 'published')
          .order('created_at', { ascending: false }),
        supabase
          .from('announcements')
          .select('*')
          .eq('class_id', cls.id)
          .eq('status', 'published')
          .order('published_at', { ascending: false })
          .limit(3),
      ]);

      setMaterials((matRes.data as LearningMaterial[]) || []);
      setCompletedIds(new Set((progRes.data || []).map((p) => p.material_id)));
      setQuizzes((quizRes.data as Quiz[]) || []);
      setAnnouncements((annRes.data as Announcement[]) || []);
    }

    const [ptsRes, bdgRes] = await Promise.all([
      supabase.from('student_points').select('points').eq('student_id', user.id),
      supabase.from('student_badges').select('id').eq('student_id', user.id),
    ]);

    const pts = (ptsRes.data || []).reduce((acc, r) => acc + (r.points || 0), 0);
    setTotalPoints(pts);
    setBadgeCount(bdgRes.data?.length || 0);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinMsg('');
    const { data, error } = await supabase.rpc('join_class_with_code', {
      p_plain_code: joinCode.trim(),
    });
    if (error || !data?.success) {
      setJoinMsg(data?.message || 'Kode kelas tidak valid.');
      return;
    }
    setJoinCode('');
    await loadData();
  };

  if (loading) {
    return <div className="py-12 text-center text-slate-500 font-bold">Memuat ruang belajarmu...</div>;
  }

  if (!myClass) {
    return (
      <div className="max-w-lg mx-auto bg-surface rounded-3xl p-8 border border-slate-200 shadow-sm text-center space-y-5 mt-8">
        <div className="w-14 h-14 rounded-2xl bg-blue-100 text-primary flex items-center justify-center mx-auto">
          <KeyRound className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">Gabung ke Kelasmu</h1>
        <p className="text-slate-600 text-sm">
          Kamu belum tergabung di kelas mana pun. Masukkan kode kelas dari Bapak/Ibu Guru di bawah ini.
        </p>
        {joinMsg && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm font-bold">{joinMsg}</div>}
        <form onSubmit={handleJoinClass} className="space-y-3">
          <input
            type="text"
            required
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Contoh: IPS1A-842"
            className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center uppercase font-extrabold tracking-widest focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-primary text-white font-extrabold hover:bg-blue-700 transition"
          >
            Gabung Kelas
          </button>
        </form>
      </div>
    );
  }

  const progressPct =
    materials.length > 0 ? Math.round((completedIds.size / materials.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Banner Sapaan Ramah Anak */}
      <div className="bg-gradient-to-r from-primary to-sky-500 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5 text-accent" /> {myClass.class_name} (Kelas {myClass.grade_level})
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Halo, {profile?.full_name}!
          </h1>
          <p className="text-blue-50 text-sm sm:text-base">
            Selamat belajar! Hari ini kita akan menjelajahi dunia IPS bersama.
          </p>
        </div>

        <div className="flex gap-3 shrink-0">
          <div className="bg-white/15 backdrop-blur rounded-2xl px-4 py-3 text-center min-w-[90px]">
            <Star className="w-5 h-5 text-accent mx-auto mb-1" />
            <div className="text-xl font-extrabold">{totalPoints}</div>
            <div className="text-xs text-blue-100">Poin</div>
          </div>
          <div className="bg-white/15 backdrop-blur rounded-2xl px-4 py-3 text-center min-w-[90px]">
            <Award className="w-5 h-5 text-accent mx-auto mb-1" />
            <div className="text-xl font-extrabold">{badgeCount}</div>
            <div className="text-xs text-blue-100">Badge</div>
          </div>
        </div>
      </div>

      {/* Progress Belajar */}
      <div className="bg-surface rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-sm font-extrabold">
          <span className="text-slate-700">Progres Belajar Materi</span>
          <span className="text-primary">{progressPct}% ({completedIds.size}/{materials.length} materi)</span>
        </div>
        <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-success rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Materi Terbaru */}
        <div className="bg-surface rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" /> Materi Belajar
            </h2>
            <Link to="/siswa/materi" className="text-xs font-extrabold text-primary hover:underline">
              Lihat Semua
            </Link>
          </div>

          {materials.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada materi yang diterbitkan guru.</p>
          ) : (
            <div className="space-y-2.5">
              {materials.slice(0, 4).map((m) => {
                const done = completedIds.has(m.id);
                return (
                  <Link
                    key={m.id}
                    to={`/siswa/materi/${m.id}`}
                    className="block p-3.5 rounded-xl border border-slate-200 hover:border-primary hover:bg-blue-50/40 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-sky-600">{m.topic}</div>
                        <div className="font-extrabold text-slate-900">{m.title}</div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-extrabold shrink-0 ${
                          done ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {done ? 'Selesai' : 'Pelajari'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Kuis Tersedia & Pengumuman */}
        <div className="space-y-6">
          <div className="bg-surface rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-lg flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-amber-500" /> Kuis Tersedia
              </h2>
              <Link to="/siswa/kuis" className="text-xs font-extrabold text-primary hover:underline">
                Lihat Semua
              </Link>
            </div>
            {quizzes.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada kuis aktif saat ini.</p>
            ) : (
              <div className="space-y-2.5">
                {quizzes.slice(0, 3).map((q) => (
                  <Link
                    key={q.id}
                    to={`/siswa/kuis/${q.id}`}
                    className="block p-3.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/30 transition"
                  >
                    <div className="font-extrabold text-slate-900">{q.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Durasi {q.duration_minutes} menit • Nilai Lulus {q.passing_score}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="bg-surface rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-extrabold text-lg flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-primary" /> Pengumuman Kelas
            </h2>
            {announcements.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada pengumuman terbaru.</p>
            ) : (
              <div className="space-y-2.5">
                {announcements.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="font-extrabold text-sm text-slate-900">{a.title}</div>
                    <p className="text-xs text-slate-600 mt-1">{a.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
