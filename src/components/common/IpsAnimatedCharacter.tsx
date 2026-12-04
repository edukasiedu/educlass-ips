import React from 'react';
import { Compass, Coins, Landmark, Users } from 'lucide-react';

export function IpsAnimatedCharacter() {
  return (
    <div className="relative flex items-center justify-center py-4 select-none">
      {/* Lencana Tematik IPS Melayang (Geografi, Sejarah, Ekonomi, Sosiologi) */}
      <div className="absolute top-2 left-2 sm:left-6 bg-white/95 backdrop-blur px-3 py-2 rounded-2xl shadow-md border border-blue-100 flex items-center gap-2 animate-float-slow z-10">
        <div className="w-8 h-8 rounded-xl bg-blue-100 text-primary flex items-center justify-center">
          <Compass className="w-4 h-4" />
        </div>
        <span className="text-xs font-extrabold text-slate-800">Geografi</span>
      </div>

      <div className="absolute top-4 right-2 sm:right-6 bg-white/95 backdrop-blur px-3 py-2 rounded-2xl shadow-md border border-amber-100 flex items-center gap-2 animate-float-reverse z-10">
        <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
          <Landmark className="w-4 h-4" />
        </div>
        <span className="text-xs font-extrabold text-slate-800">Sejarah</span>
      </div>

      <div className="absolute bottom-6 left-2 sm:left-4 bg-white/95 backdrop-blur px-3 py-2 rounded-2xl shadow-md border border-emerald-100 flex items-center gap-2 animate-float-reverse z-10">
        <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
          <Coins className="w-4 h-4" />
        </div>
        <span className="text-xs font-extrabold text-slate-800">Ekonomi</span>
      </div>

      <div className="absolute bottom-4 right-2 sm:right-4 bg-white/95 backdrop-blur px-3 py-2 rounded-2xl shadow-md border border-sky-100 flex items-center gap-2 animate-float-slow z-10">
        <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
          <Users className="w-4 h-4" />
        </div>
        <span className="text-xs font-extrabold text-slate-800">Sosiologi</span>
      </div>

      {/* Ilustrasi Karakter Pelajar Penjelajah IPS (SVG Bergerak) */}
      <svg
        viewBox="0 0 320 300"
        className="w-72 sm:w-80 h-auto drop-shadow-md animate-float-slow"
        aria-label="Karakter Penjelajah IPS"
      >
        {/* Lingkaran Latar */}
        <circle cx="160" cy="155" r="112" fill="#DBEAFE" />
        <circle cx="160" cy="155" r="94" fill="#EFF6FF" />

        {/* Globe / Bumi di Latar Belakang */}
        <g opacity="0.9">
          <circle cx="92" cy="95" r="30" fill="#38BDF8" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M75 86 Q88 78 96 90 Q105 95 94 106 Q82 108 75 95 Z" fill="#22C55E" />
          <path d="M102 74 Q112 80 110 92 Q102 88 102 74 Z" fill="#22C55E" />
          <ellipse cx="92" cy="95" rx="30" ry="10" fill="none" stroke="#BAE6FD" strokeWidth="1.5" strokeDasharray="3 3" />
        </g>

        {/* Badan Karakter Pelajar SMP (Seragam Biru-Putih) */}
        <path d="M115 260 C115 205, 205 205, 205 260 Z" fill="#2563EB" />
        <path d="M135 205 L160 232 L185 205 Z" fill="#FFFFFF" />
        {/* Dasi Pelajar */}
        <path d="M156 212 L164 212 L162 238 L160 242 L158 238 Z" fill="#1D4ED8" />

        {/* Lengan Kiri Memegang Buku IPS */}
        <rect x="102" y="196" width="38" height="44" rx="6" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" transform="rotate(-10 120 218)" />
        <text x="111" y="222" fontSize="11" fontWeight="800" fill="#854D0E" transform="rotate(-10 120 218)">
          IPS
        </text>

        {/* Lengan Kanan Melambai */}
        <g className="animate-wave-hand">
          <path d="M192 212 Q226 196 232 168" fill="none" stroke="#FDBA74" strokeWidth="16" strokeLinecap="round" />
          <circle cx="234" cy="164" r="10" fill="#FDBA74" />
        </g>

        {/* Kepala & Wajah */}
        <circle cx="160" cy="145" r="46" fill="#FED7AA" />
        {/* Rambut */}
        <path d="M114 140 C114 96, 206 96, 206 140 C196 120, 128 118, 114 140 Z" fill="#1E293B" />
        {/* Topi Penjelajah / Pita */}
        <ellipse cx="160" cy="108" rx="44" ry="8" fill="#2563EB" />

        {/* Mata Berkedip */}
        <g className="animate-blink">
          <circle cx="143" cy="146" r="5" fill="#1E293B" />
          <circle cx="177" cy="146" r="5" fill="#1E293B" />
          <circle cx="145" cy="144" r="1.8" fill="#FFFFFF" />
          <circle cx="179" cy="144" r="1.8" fill="#FFFFFF" />
        </g>

        {/* Pipi & Senyum Ramah */}
        <circle cx="131" cy="157" r="5" fill="#FDA4AF" opacity="0.6" />
        <circle cx="189" cy="157" r="5" fill="#FDA4AF" opacity="0.6" />
        <path d="M148 164 Q160 176 172 164" fill="none" stroke="#9A3412" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
}
