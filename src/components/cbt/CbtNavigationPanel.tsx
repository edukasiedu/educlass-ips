import React from 'react';
import { CheckCircle2, Flag, Send } from 'lucide-react';
import { StudentQuizQuestion } from '../../types';

interface CbtNavigationPanelProps {
  questions: StudentQuizQuestion[];
  currentIdx: number;
  answers: Record<string, string>;
  flaggedIds: Set<string>;
  onSelectQuestion: (index: number) => void;
  onFinishClick: () => void;
}

export function CbtNavigationPanel({
  questions,
  currentIdx,
  answers,
  flaggedIds,
  onSelectQuestion,
  onFinishClick,
}: CbtNavigationPanelProps) {
  const answeredCount = questions.filter((q) => Boolean(answers[q.id]?.trim())).length;
  const unansweredCount = questions.length - answeredCount;
  const flaggedCount = flaggedIds.size;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-5">
      <div>
        <h2 className="font-bold text-sm text-slate-900">Navigasi Nomor Soal</h2>
        <p className="text-xs text-slate-500 mt-0.5">Klik nomor untuk berpindah soal</p>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {questions.map((item, idx) => {
          const isCurrent = idx === currentIdx;
          const isFlagged = flaggedIds.has(item.id);
          const isAnswered = Boolean(answers[item.id]?.trim());

          let btnClass = 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200';
          if (isCurrent) {
            btnClass = 'bg-primary text-white border-primary ring-2 ring-blue-200';
          } else if (isFlagged) {
            btnClass = 'bg-amber-100 text-amber-800 border-amber-300';
          } else if (isAnswered) {
            btnClass = 'bg-emerald-100 text-emerald-800 border-emerald-300';
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectQuestion(idx)}
              className={`h-10 rounded-xl border font-bold text-sm transition flex items-center justify-center relative ${btnClass}`}
            >
              {idx + 1}
              {isFlagged && !isCurrent && (
                <span className="w-2 h-2 rounded-full bg-amber-500 absolute -top-0.5 -right-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legenda Warna */}
      <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-3 border-t border-slate-100">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-primary shrink-0" /> Sedang dibuka
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-emerald-400 shrink-0" /> Sudah dijawab
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-amber-400 shrink-0" /> Ditandai
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-slate-200 shrink-0" /> Belum dijawab
        </div>
      </div>

      {/* Ringkasan Pengerjaan */}
      <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-2 text-xs">
        <div className="font-bold text-slate-700">Ringkasan Pengerjaan</div>
        <div className="flex justify-between text-slate-600">
          <span>Total Soal</span>
          <span className="font-bold text-slate-900">{questions.length}</span>
        </div>
        <div className="flex justify-between text-emerald-700">
          <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Sudah Dijawab</span>
          <span className="font-bold">{answeredCount}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Belum Dijawab</span>
          <span className="font-bold">{unansweredCount}</span>
        </div>
        <div className="flex justify-between text-amber-700">
          <span className="flex items-center gap-1"><Flag className="w-3.5 h-3.5" /> Ditandai Tinjau</span>
          <span className="font-bold">{flaggedCount}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onFinishClick}
        className="w-full py-3 rounded-xl bg-primary text-white font-bold text-sm hover:bg-blue-700 transition inline-flex items-center justify-center gap-2 shadow-xs"
      >
        <Send className="w-4 h-4" /> Selesaikan Ujian
      </button>
    </div>
  );
}
