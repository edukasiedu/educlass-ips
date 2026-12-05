import React from 'react';
import { AlertTriangle, Clock, GraduationCap, LayoutGrid, LogOut, Wifi, WifiOff } from 'lucide-react';

interface CbtHeaderProps {
  quizTitle: string;
  subjectName: string;
  studentName: string;
  isOnline: boolean;
  secondsLeft: number;
  answeredCount: number;
  totalQuestions: number;
  onOpenDrawer: () => void;
  onExitClick: () => void;
}

export function CbtHeader({
  quizTitle,
  subjectName,
  studentName,
  isOnline,
  secondsLeft,
  answeredCount,
  totalQuestions,
  onOpenDrawer,
  onExitClick,
}: CbtHeaderProps) {
  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const isUnder5Min = secondsLeft > 0 && secondsLeft < 300;
  const isUnder10Min = secondsLeft >= 300 && secondsLeft < 600;

  const timerStyle = isUnder5Min
    ? 'bg-red-50 border-red-300 text-red-700 animate-pulse'
    : isUnder10Min
    ? 'bg-amber-50 border-amber-300 text-amber-800'
    : 'bg-blue-50 border-blue-200 text-primary';

  const initials = studentName
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
        {/* Kiri: Identitas Platform & Ujian */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              EDUCLASS CBT • {subjectName}
            </div>
            <h1 className="font-bold text-sm sm:text-base text-slate-900 truncate">{quizTitle}</h1>
          </div>
        </div>

        {/* Kanan: Daftar Soal (Mobile/Tablet) + Timer + Koneksi + Peserta + Keluar */}
        <div className="flex items-center gap-2 sm:gap-3 ml-auto">
          {/* Tombol Daftar Soal sejajar dengan Timer pada Tablet & Smartphone */}
          <button
            type="button"
            onClick={onOpenDrawer}
            className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 hover:bg-slate-100"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{answeredCount}/{totalQuestions}</span>
          </button>

          {/* Timer HH:MM:SS */}
          <div className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border font-mono font-bold text-xs sm:text-sm ${timerStyle}`}>
            {isUnder5Min ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <Clock className="w-4 h-4 shrink-0" />}
            <span>{formattedTime}</span>
          </div>

          {/* Indikator Koneksi */}
          <div
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border ${
              isOnline
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
            title={isOnline ? 'Koneksi internet stabil' : 'Koneksi terputus'}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </div>

          {/* Avatar & Nama Peserta */}
          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">
              {initials}
            </div>
            <span className="text-xs font-semibold text-slate-700 max-w-[140px] truncate">{studentName}</span>
          </div>

          {/* Tombol Keluar */}
          <button
            type="button"
            onClick={onExitClick}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>

      {isUnder5Min && (
        <div className="bg-red-600 text-white text-xs font-semibold text-center py-1 px-3">
          Perhatian: Waktu ujian tersisa kurang dari 5 menit! Segera periksa dan selesaikan jawaban Anda.
        </div>
      )}
    </header>
  );
}
