import React from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, CheckCircle2, ClipboardCheck, Globe2, GraduationCap, Sparkles, Users } from 'lucide-react';
import { IpsAnimatedCharacter } from '../../components/common/IpsAnimatedCharacter';

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-ink font-student">
      {/* Navbar */}
      <header className="bg-surface/90 backdrop-blur border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-primary text-white flex items-center justify-center shadow-sm">
              <Globe2 className="w-6 h-6 text-accent" />
            </div>
            <div>
              <span className="font-extrabold text-xl text-primary">EDUCLASS</span>{' '}
              <span className="font-extrabold text-xl text-amber-500">IPS</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/login?role=teacher"
              className="px-4 py-2 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              Masuk Guru
            </Link>
            <Link
              to="/login?role=student"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-primary text-white hover:bg-blue-700 shadow-sm transition"
            >
              Masuk Siswa
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 via-sky-50 to-amber-50 py-14 sm:py-20 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 grid md:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold uppercase tracking-wide">
              <Sparkles className="w-4 h-4" /> Untuk Siswa SMP Kelas 1–3 (VII–IX)
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
              Belajar IPS SMP Jadi Lebih Interaktif dan Terstruktur!
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              EDUCLASS IPS membantu siswa SMP kelas 1, 2, dan 3 (VII–IX) memahami dinamika sosial, geografi, ekonomi, dan sejarah lewat materi flipbook PDF, video pembelajaran, kuis CBT, serta pencapaian poin per bab.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/daftar"
                className="px-6 py-3.5 rounded-2xl bg-primary text-white font-extrabold text-base hover:bg-blue-700 shadow-md transition"
              >
                Daftar Siswa dengan Kode Kelas
              </Link>
              <Link
                to="/login?role=teacher"
                className="px-6 py-3.5 rounded-2xl bg-surface border-2 border-slate-200 text-slate-800 font-extrabold text-base hover:border-primary hover:text-primary transition"
              >
                Masuk sebagai Guru
              </Link>
            </div>
          </div>

          <div className="space-y-5">
            <IpsAnimatedCharacter />
            <div className="bg-surface rounded-3xl p-6 shadow-lg border border-slate-100 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-primary flex items-center justify-center">
                <GraduationCap className="w-7 h-7" />
              </div>
              <div>
                <h2 className="font-extrabold text-lg text-slate-900">Kurikulum IPS SMP</h2>
                <p className="text-sm text-slate-500">Materi terstruktur sesuai tingkat kelas</p>
              </div>
            </div>
            <div className="space-y-3">
              {[
                { grade: 'Kelas 1', desc: 'Ruang & Interaksi Antarruang, Lembaga Sosial, dan Sejarah Praaksara' },
                { grade: 'Kelas 2', desc: 'Interaksi Sosial, Mobilitas Sosial, dan Penguatan Ekonomi Maritim' },
                { grade: 'Kelas 3', desc: 'Interaksi Antarnegara, Perubahan Sosial Budaya, dan Perdagangan Internasional' },
              ].map((item) => (
                <div
                  key={item.grade}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                  <div>
                    <div className="font-extrabold text-slate-900">{item.grade}</div>
                    <div className="text-sm text-slate-600">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fitur Utama */}
      <section className="py-14 max-w-6xl mx-auto px-4 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Dirancang Khusus untuk Guru dan Siswa SMP
          </h2>
          <p className="text-slate-600 mt-2">
            Aman, ramah anak, mudah diakses lewat HP, tablet, maupun komputer.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: BookOpen,
              title: 'Materi Ramah Anak',
              desc: 'Teks ringkas, tujuan belajar jelas, gambar, dan video pembelajaran.',
              color: 'bg-blue-100 text-primary',
            },
            {
              icon: ClipboardCheck,
              title: 'Kuis Otomatis',
              desc: 'Latihan pilihan ganda dan benar/salah dengan penilaian otomatis.',
              color: 'bg-sky-100 text-sky-600',
            },
            {
              icon: Award,
              title: 'Poin & Badge',
              desc: 'Motivasi belajar tanpa peringkat publik yang mempermalukan siswa.',
              color: 'bg-amber-100 text-amber-600',
            },
            {
              icon: Users,
              title: 'Pantauan Guru',
              desc: 'Guru dapat mengelola kelas, materi, pengumuman, dan ekspor nilai CSV.',
              color: 'bg-emerald-100 text-emerald-600',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="bg-surface p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${feat.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-slate-900">{feat.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-surface border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        <p>© {new Date().getFullYear()} EDUCLASS IPS — Media Pembelajaran IPS SMP Kelas 1–3</p>
      </footer>
    </div>
  );
}
