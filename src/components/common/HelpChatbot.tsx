import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bot, MessageCircle, Send, X } from 'lucide-react';

interface ChatMessage {
  id: number;
  sender: 'bot' | 'user';
  text: string;
}

interface KnowledgeRule {
  keywords: string[];
  answer: string;
}

const RULES: KnowledgeRule[] = [
  {
    keywords: ['kode kelas', 'gabung kelas', 'masuk kelas', 'daftar siswa', 'nisn'],
    answer:
      'Untuk bergabung ke kelas: daftar akun Siswa menggunakan Nama Lengkap, NISN, Email, dan Password. Setelah masuk ke Dashboard Siswa, masukkan Kode Kelas dari Bapak/Ibu Guru.',
  },
  {
    keywords: ['guru', 'nip', 'buat kelas', 'kode baru', 'ekspor', 'excel', 'laporan'],
    answer:
      'Guru login menggunakan NIP dan Password. Di Portal Guru, Anda bisa membuat kelas (Kelas 1–3 SMP), membagikan Kode Kelas, menyusun Bab/Subbab/Materi PDF, membuat kuis (Pilihan Ganda A–D, Benar-Salah, Uraian), serta mengunduh Laporan Nilai dalam format Excel (.xlsx).',
  },
  {
    keywords: ['materi', 'pdf', 'flipbook', 'video', 'tonton', 'baca'],
    answer:
      'Buka menu Materi IPS lalu pilih materi yang tersedia. Jika guru melampirkan PDF, klik "Buka Flipbook" untuk membaca seperti buku. Klik "Tonton Video" untuk memutar video di pop-up, dan klik "Tandai Materi Selesai" untuk mendapat +10 poin.',
  },
  {
    keywords: ['kuis', 'cbt', 'ujian', 'remidi', 'kkm', 'uraian', 'nilai', 'percobaan'],
    answer:
      'Kuis menggunakan tampilan CBT dengan soal & opsi jawaban acak. Batas pengerjaan maksimal 3 kali (KKM 75; jika percobaan ke-3 nilai masih di bawah 75, otomatis diset ke 75). Jika ada soal uraian, nilai akhir menunggu koreksi dari Guru.',
  },
  {
    keywords: ['poin', 'badge', 'lencana', 'pencapaian'],
    answer:
      'Poin didapat dari: selesai materi (+10 poin), selesai 1 Bab (+30 poin), selesai kuis (+10 poin), dan nilai kuis minimal 80 (+20 poin). Cek rincian poin per Bab/Subbab dan koleksi lencana di menu Pencapaian.',
  },
  {
    keywords: ['lupa', 'sandi', 'password', 'reset', 'ganti'],
    answer:
      'Jika lupa kata sandi, klik "Lupa kata sandi?" di halaman Login lalu masukkan email terdaftar. Jika sudah masuk sebagai Siswa, kata sandi juga bisa diubah langsung di menu Profil Saya.',
  },
  {
    keywords: ['halo', 'hai', 'assalamualaikum', 'pagi', 'siang', 'sore', 'malam', 'terima kasih', 'makasih'],
    answer:
      'Halo! Saya Asisten Bantuan EDUCLASS IPS. Silakan pilih tombol topik di bawah atau ketik kata kunci seperti: kode kelas, materi flipbook, kuis CBT, poin, atau lupa sandi.',
  },
];

const QUICK_TOPICS = [
  { label: 'Cara Gabung Kelas', query: 'kode kelas' },
  { label: 'Aturan Kuis & Remidi', query: 'kuis remidi' },
  { label: 'Flipbook PDF & Video', query: 'materi flipbook' },
  { label: 'Lupa Kata Sandi', query: 'lupa sandi' },
];

function findReply(input: string): string {
  const lower = input.toLowerCase();
  for (const rule of RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return rule.answer;
    }
  }
  return 'Maaf, saya belum menemukan jawaban untuk kata tersebut. Coba ketik kata kunci seperti "kode kelas", "materi", "kuis", "poin", "guru", atau "lupa sandi", atau pilih tombol topik di bawah.';
}

export function HelpChatbot() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'bot',
      text: 'Halo! Ada yang bisa saya bantu seputar EDUCLASS IPS? Pilih topik di bawah atau ketik pertanyaanmu.',
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = { id: Date.now(), sender: 'user', text: trimmed };
    const botMsg: ChatMessage = { id: Date.now() + 1, sender: 'bot', text: findReply(trimmed) };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  // Sembunyikan chatbot saat siswa sedang mengerjakan kuis CBT
  if (/^\/siswa\/kuis\/[^/]+/.test(location.pathname)) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-[90] font-student">
      {open ? (
        <div className="w-[calc(100vw-2rem)] sm:w-80 bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[75vh]">
          {/* Header */}
          <div className="bg-primary text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5 text-accent" />
              </div>
              <div>
                <div className="font-extrabold text-sm leading-tight">Bantuan EDUCLASS</div>
                <div className="text-[11px] text-blue-100">Asisten Otomatis (Non-AI)</div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-white/20 transition"
              aria-label="Tutup Bantuan"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 p-3.5 space-y-2.5 overflow-y-auto bg-slate-50 min-h-[220px]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-primary text-white rounded-br-sm font-semibold'
                      : 'bg-white text-slate-700 border border-slate-200 rounded-bl-sm shadow-2xs'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Quick Replies */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
            {QUICK_TOPICS.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => sendMessage(q.query)}
                className="px-2.5 py-1 rounded-full bg-blue-50 text-primary text-[11px] font-bold hover:bg-blue-100 transition"
              >
                {q.label}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ketik pertanyaan..."
              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              className="p-2.5 rounded-xl bg-primary text-white hover:bg-blue-700 transition shrink-0"
              aria-label="Kirim"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-primary text-white font-extrabold text-sm shadow-lg hover:bg-blue-700 transition"
          aria-label="Buka Chatbot Bantuan"
        >
          <MessageCircle className="w-5 h-5 text-accent" />
          <span className="hidden sm:inline">Bantuan</span>
        </button>
      )}
    </div>
  );
}
