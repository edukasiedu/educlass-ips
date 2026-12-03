import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import ExcelJS from 'exceljs';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Chapter, ClassRoom, Subchapter } from '../../types';

interface ReportRow {
  student_name: string;
  nisn: string;
  class_id: string;
  class_name: string;
  chapter_id: string;
  chapter_title: string;
  subchapter_id: string;
  subchapter_title: string;
  quiz_title: string;
  attempt_number: number;
  score: number;
  submitted_at: string;
}

export function TeacherReportsPage() {
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [subchapters, setSubchapters] = useState<Subchapter[]>([]);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterClass, setFilterClass] = useState('ALL');
  const [filterChapter, setFilterChapter] = useState('ALL');
  const [filterSubchapter, setFilterSubchapter] = useState('ALL');

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [clsRes, chRes, subRes, attRes] = await Promise.all([
        supabase.from('classes').select('*').eq('teacher_id', user.id),
        supabase.from('chapters').select('*').eq('teacher_id', user.id),
        supabase.from('subchapters').select('*'),
        supabase
          .from('quiz_attempts')
          .select('attempt_number, score, submitted_at, profiles(full_name, nisn), quizzes(title, class_id, chapter_id, subchapter_id, classes(class_name, teacher_id), chapters(title), subchapters(title))')
          .eq('status', 'graded')
          .order('submitted_at', { ascending: false }),
      ]);

      setClasses((clsRes.data as ClassRoom[]) || []);
      setChapters((chRes.data as Chapter[]) || []);
      setSubchapters((subRes.data as Subchapter[]) || []);

      const mapped: ReportRow[] = [];
      for (const a of (attRes.data as any[]) || []) {
        if (a.quizzes?.classes?.teacher_id === user.id) {
          mapped.push({
            student_name: a.profiles?.full_name || '-',
            nisn: a.profiles?.nisn || '-',
            class_id: a.quizzes?.class_id || '',
            class_name: a.quizzes?.classes?.class_name || '-',
            chapter_id: a.quizzes?.chapter_id || '',
            chapter_title: a.quizzes?.chapters?.title || '-',
            subchapter_id: a.quizzes?.subchapter_id || '',
            subchapter_title: a.quizzes?.subchapters?.title || '-',
            quiz_title: a.quizzes?.title || '-',
            attempt_number: a.attempt_number || 1,
            score: Number(a.score ?? 0),
            submitted_at: a.submitted_at ? new Date(a.submitted_at).toLocaleString('id-ID') : '-',
          });
        }
      }
      setRows(mapped);
      setLoading(false);
    })();
  }, [user?.id]);

  const filteredChapters = useMemo(
    () => (filterClass === 'ALL' ? chapters : chapters.filter((c) => c.class_id === filterClass)),
    [chapters, filterClass]
  );

  const filteredSubchapters = useMemo(
    () => (filterChapter === 'ALL' ? subchapters : subchapters.filter((s) => s.chapter_id === filterChapter)),
    [subchapters, filterChapter]
  );

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (filterClass !== 'ALL' && r.class_id !== filterClass) return false;
      if (filterChapter !== 'ALL' && r.chapter_id !== filterChapter) return false;
      if (filterSubchapter !== 'ALL' && r.subchapter_id !== filterSubchapter) return false;
      return true;
    });
  }, [rows, filterClass, filterChapter, filterSubchapter]);

  const exportExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Laporan Nilai IPS');

    ws.columns = [
      { header: 'No', key: 'no', width: 6 },
      { header: 'Nama Siswa', key: 'student_name', width: 24 },
      { header: 'NISN', key: 'nisn', width: 16 },
      { header: 'Kelas', key: 'class_name', width: 14 },
      { header: 'Bab', key: 'chapter_title', width: 24 },
      { header: 'Subbab', key: 'subchapter_title', width: 24 },
      { header: 'Judul Kuis', key: 'quiz_title', width: 24 },
      { header: 'Percobaan', key: 'attempt_number', width: 12 },
      { header: 'Nilai', key: 'score', width: 10 },
      { header: 'Keterangan', key: 'status', width: 15 },
    ];

    const headerRow = ws.getRow(1);
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' },
      };
    });

    filteredRows.forEach((r, idx) => {
      const row = ws.addRow({
        no: idx + 1,
        student_name: r.student_name,
        nisn: r.nisn,
        class_name: r.class_name,
        chapter_title: r.chapter_title,
        subchapter_title: r.subchapter_title,
        quiz_title: r.quiz_title,
        attempt_number: r.attempt_number,
        score: r.score,
        status: r.score >= 75 ? 'Tuntas (KKM 75)' : 'Belum Tuntas',
      });
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' },
        };
      });
    });

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Laporan-Nilai-EDUCLASS-IPS.xlsx';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan Nilai Siswa</h1>
          <p className="text-sm text-slate-500">Filter berdasarkan kelas, bab, atau subbab lalu ekspor ke Excel.</p>
        </div>
        <button
          onClick={exportExcel}
          disabled={filteredRows.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-success text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-50"
        >
          <Download className="w-4 h-4" /> Unduh Excel (.xlsx)
        </button>
      </div>

      {/* Filter */}
      <div className="bg-surface p-4 rounded-2xl border border-slate-200 grid sm:grid-cols-3 gap-3">
        <select
          value={filterClass}
          onChange={(e) => {
            setFilterClass(e.target.value);
            setFilterChapter('ALL');
            setFilterSubchapter('ALL');
          }}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
        >
          <option value="ALL">Semua Kelas</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.class_name}</option>)}
        </select>

        <select
          value={filterChapter}
          onChange={(e) => {
            setFilterChapter(e.target.value);
            setFilterSubchapter('ALL');
          }}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
        >
          <option value="ALL">Semua Bab</option>
          {filteredChapters.map((ch) => <option key={ch.id} value={ch.id}>{ch.title}</option>)}
        </select>

        <select
          value={filterSubchapter}
          onChange={(e) => setFilterSubchapter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
        >
          <option value="ALL">Semua Subbab</option>
          {filteredSubchapters.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Memuat laporan...</p>
      ) : filteredRows.length === 0 ? (
        <div className="bg-surface p-8 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
          Belum ada data nilai untuk filter ini.
        </div>
      ) : (
        <div className="bg-surface rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Nama Siswa</th>
                <th className="px-4 py-3 font-semibold">NISN</th>
                <th className="px-4 py-3 font-semibold">Kelas</th>
                <th className="px-4 py-3 font-semibold">Bab / Subbab</th>
                <th className="px-4 py-3 font-semibold">Kuis</th>
                <th className="px-4 py-3 font-semibold text-center">Ke-</th>
                <th className="px-4 py-3 font-semibold text-right">Nilai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{r.student_name}</td>
                  <td className="px-4 py-3 text-slate-600">{r.nisn}</td>
                  <td className="px-4 py-3 text-slate-600">{r.class_name}</td>
                  <td className="px-4 py-3 text-slate-600 text-xs">{r.chapter_title} / {r.subchapter_title}</td>
                  <td className="px-4 py-3 text-slate-700">{r.quiz_title}</td>
                  <td className="px-4 py-3 text-center text-slate-600">{r.attempt_number}</td>
                  <td className="px-4 py-3 text-right font-bold text-primary">{r.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
