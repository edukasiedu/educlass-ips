import React from 'react';
import { AlertCircle, CheckCircle2, Flag, Send } from 'lucide-react';

interface CbtConfirmModalProps {
  total: number;
  answered: number;
  unanswered: number;
  flagged: number;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function CbtConfirmModal({
  total,
  answered,
  unanswered,
  flagged,
  submitting,
  onCancel,
  onConfirm,
}: CbtConfirmModalProps) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[120] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900">Konfirmasi Selesaikan Ujian</h3>
          <p className="text-sm text-slate-600">
            Periksa kembali ringkasan pengerjaan Anda sebelum mengumpulkan jawaban.
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Total Soal</span>
            <span className="font-bold text-slate-900">{total}</span>
          </div>
          <div className="flex items-center justify-between text-emerald-700">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Sudah Dijawab</span>
            <span className="font-bold">{answered}</span>
          </div>
          <div className="flex items-center justify-between text-slate-700">
            <span className="flex items-center gap-1.5"><AlertCircle className="w-4 h-4 text-slate-400" /> Belum Dijawab</span>
            <span className="font-bold">{unanswered}</span>
          </div>
          <div className="flex items-center justify-between text-amber-700">
            <span className="flex items-center gap-1.5"><Flag className="w-4 h-4" /> Ditandai untuk Ditinjau</span>
            <span className="font-bold">{flagged}</span>
          </div>
        </div>

        {unanswered > 0 && (
          <p className="text-xs font-semibold text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
            Masih ada {unanswered} soal yang belum dijawab. Anda tetap bisa kembali untuk melengkapinya.
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Kembali ke Ujian
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-blue-700 inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Mengirim...' : 'Ya, Selesaikan Ujian'}
          </button>
        </div>
      </div>
    </div>
  );
}
