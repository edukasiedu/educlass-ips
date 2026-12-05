import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Home,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { supabase } from '../lib/supabase';

export function StudentLayout() {
  const { user, profile, signOut } = useAuth();
  const { confirmAction, showAlert } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [hasNewMaterial, setHasNewMaterial] = useState(false);
  const [hasNewQuiz, setHasNewQuiz] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: member } = await supabase
        .from('class_members')
        .select('class_id')
        .eq('student_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (!member?.class_id) return;

      const [matRes, progRes, quizRes, attRes] = await Promise.all([
        supabase.from('learning_materials').select('id').eq('class_id', member.class_id).eq('status', 'published'),
        supabase.from('material_progress').select('material_id').eq('student_id', user.id).eq('status', 'completed'),
        supabase.from('quizzes').select('id').eq('class_id', member.class_id).eq('status', 'published'),
        supabase.from('quiz_attempts').select('quiz_id').eq('student_id', user.id),
      ]);

      const doneMat = new Set((progRes.data || []).map((p) => p.material_id));
      const unreadMat = (matRes.data || []).some((m) => !doneMat.has(m.id));
      setHasNewMaterial(unreadMat);

      const triedQuiz = new Set((attRes.data || []).map((a) => a.quiz_id));
      const unreadQuiz = (quizRes.data || []).some((q) => !triedQuiz.has(q.id));
      setHasNewQuiz(unreadQuiz);
    })();
  }, [user?.id, location.pathname]);

  const navItems = [
    { to: '/siswa', label: 'Dashboard', icon: Home, dot: false },
    { to: '/siswa/materi', label: 'Materi IPS', icon: BookOpen, dot: hasNewMaterial },
    { to: '/siswa/kuis', label: 'Kuis & Evaluasi', icon: ClipboardList, dot: hasNewQuiz },
    { to: '/siswa/pencapaian', label: 'Pencapaian', icon: Award, dot: false },
    { to: '/siswa/profil', label: 'Profil Saya', icon: User, dot: false },
  ];

  const handleLogout = async () => {
    if (!(await confirmAction({ title: 'Keluar dari Akun', message: 'Yakin ingin keluar dari aplikasi?', confirmText: 'Ya, Keluar', danger: true }))) return;
    await signOut();
    showAlert('Anda berhasil keluar dari akun.', 'info');
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-background text-ink font-student">
      {/* Sidebar Desktop (Menyesuaikan tampilan Admin/Guru) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto shrink-0 bg-surface border-r border-slate-200 p-4">
        <div className="flex items-center gap-2.5 px-2 py-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-slate-900 leading-tight">EDUCLASS IPS</div>
            <div className="text-xs text-slate-500">Portal Siswa SMP</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/siswa'
                ? location.pathname === '/siswa'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition ${
                  active
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.dot && (
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white"
                    title="Ada materi/kuis baru"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 pt-4 mt-4">
          <div className="px-3 mb-3">
            <p className="text-sm font-bold text-slate-800 truncate">{profile?.full_name}</p>
            <p className="text-xs text-slate-500 truncate">NISN: {profile?.nisn || '-'}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-surface border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-primary" />
            <span className="font-extrabold text-slate-900">EDUCLASS IPS</span>
          </div>
          <button
            onClick={() => setOpen(!open)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 relative"
            aria-label="Toggle Menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            {(hasNewMaterial || hasNewQuiz) && !open && (
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 absolute top-1.5 right-1.5" />
            )}
          </button>
        </header>

        {open && (
          <div className="lg:hidden sticky top-[57px] z-20 bg-surface border-b border-slate-200 px-4 py-3 space-y-1 shadow-md">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.to === '/siswa'
                  ? location.pathname === '/siswa'
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition ${
                    active
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.dot && <span className="w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white" />}
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-bold text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
