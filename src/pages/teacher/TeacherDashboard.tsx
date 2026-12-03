import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ClipboardCheck, PlusCircle, TrendingUp, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

export function TeacherDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({
    classes: 0,
    students: 0,
    materials: 0,
    quizzes: 0,
    avgScore: 0,
  });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: cls } = await supabase
        .from('classes')
        .select('id')
        .eq('teacher_id', user.id)
        .eq('status', 'active');
      const classIds = (cls || []).map((c) => c.id);

      if (classIds.length === 0) {
        setStats({ classes: 0, students: 0, materials: 0, quizzes: 0, avgScore: 0 });
        return;
      }

      const [memRes, matRes, quizRes] = await Promise.all([
        supabase.from('class_members').select('id', { count: 'exact' }).in('class_id', classIds).eq('status', 'active'),
        supabase.from('learning_materials').select('id', { count: 'exact' }).in('class_id', classIds),
        supabase.from('quizzes').select('id').in('class_id', classIds),
      ]);

      const quizIds = (quizRes.data || []).map((q) => q.id);
      let avgScore = 0;
      if (quizIds.length > 0) {
        const { data: attData } = await supabase
          .from('quiz_attempts')
          .select('score')
          .in('quiz_id', quizIds)
          .eq('status', 'graded');
        const scores = (attData || []).map((a) => Number(a.score || 0));
        if (scores.length > 0) {
          avgScore = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
        }
      }

      setStats({
        classes: classIds.length,
        students: memRes.count || 0,
        materials: matRes.count || 0,
        quizzes: quizIds.length,
        avgScore,
      });
    })();
  }, [user?.id]);

  const cards = [
    { label: 'Kelas Aktif', value: stats.classes, icon: Users, color: 'bg-blue-100 text-primary' },
    { label: 'Total Siswa', value: stats.students, icon: Users, color: 'bg-sky-100 text-sky-600' },
    { label: 'Materi IPS', value: stats.materials, icon: BookOpen, color: 'bg-emerald-100 text-emerald-600' },
    { label: 'Kuis Dibuat', value: stats.quizzes, icon: ClipboardCheck, color: 'bg-amber-100 text-amber-600' },
    { label: 'Rata-rata Nilai', value: stats.avgScore, icon: TrendingUp, color: 'bg-purple-100 text-purple-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Guru</h1>
          <p className="text-sm text-slate-500">Selamat datang, {profile?.full_name}</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/guru/kelas"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-blue-700"
          >
            <PlusCircle className="w-4 h-4" /> Kelola Kelas
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-surface p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{c.value}</div>
              <div className="text-xs font-medium text-slate-500">{c.label}</div>
            </div>
          );
        })}
      </div>

      <div className="bg-surface p-6 rounded-2xl border border-slate-200 space-y-3">
        <h2 className="font-bold text-lg text-slate-900">Langkah Cepat Memulai</h2>
        <ol className="list-decimal list-inside text-sm text-slate-600 space-y-1.5">
          <li>Buat kelas baru (Kelas 1, 2, atau 3) di menu <strong>Manajemen Kelas</strong>.</li>
          <li>Generate <strong>Kode Kelas</strong> lalu bagikan kepada siswa untuk pendaftaran.</li>
          <li>Tambahkan <strong>Materi IPS</strong> dan terbitkan agar dapat dibaca siswa.</li>
          <li>Buat <strong>Kuis & Evaluasi</strong> dan pantau hasil belajar di menu <strong>Laporan Nilai</strong>.</li>
        </ol>
      </div>
    </div>
  );
}
