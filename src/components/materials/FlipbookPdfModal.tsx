import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, ExternalLink, Loader2, X } from 'lucide-react';

declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

function loadPdfJs(): Promise<any> {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) {
      resolve(window.pdfjsLib);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      } else {
        reject(new Error('PDF.js gagal dimuat'));
      }
    };
    script.onerror = () => reject(new Error('Gagal memuat library PDF.js'));
    document.head.appendChild(script);
  });
}

export function FlipbookPdfModal({
  pdfUrl,
  title,
  onClose,
}: {
  pdfUrl: string;
  title: string;
  onClose: () => void;
}) {
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState(0);
  const [leftPage, setLeftPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fallbackIframe, setFallbackIframe] = useState(false);
  const [flipDir, setFlipDir] = useState<'next' | 'prev' | null>(null);

  const leftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const pdfjs = await loadPdfJs();
        const doc = await pdfjs.getDocument(pdfUrl).promise;
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLeftPage(1);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setFallbackIframe(true);
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl]);

  const renderPageToCanvas = async (pageNum: number, canvas: HTMLCanvasElement | null) => {
    if (!pdfDoc || !canvas || pageNum < 1 || pageNum > numPages) return;
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.35 });
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: ctx, viewport }).promise;
  };

  useEffect(() => {
    if (!pdfDoc || fallbackIframe) return;
    renderPageToCanvas(leftPage, leftCanvasRef.current);
    if (leftPage + 1 <= numPages) {
      renderPageToCanvas(leftPage + 1, rightCanvasRef.current);
    } else if (rightCanvasRef.current) {
      const ctx = rightCanvasRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, rightCanvasRef.current.width, rightCanvasRef.current.height);
    }
  }, [pdfDoc, leftPage, numPages, fallbackIframe]);

  const goNext = () => {
    const step = window.innerWidth >= 768 ? 2 : 1;
    if (leftPage + step <= numPages) {
      setFlipDir('next');
      setLeftPage((p) => p + step);
      setTimeout(() => setFlipDir(null), 250);
    }
  };

  const goPrev = () => {
    const step = window.innerWidth >= 768 ? 2 : 1;
    if (leftPage - step >= 1) {
      setFlipDir('prev');
      setLeftPage((p) => Math.max(1, p - step));
      setTimeout(() => setFlipDir(null), 250);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-[120] flex flex-col p-3 sm:p-6">
      {/* Header Flipbook */}
      <div className="bg-slate-900 text-white rounded-t-2xl px-4 py-3 flex items-center justify-between gap-3 border-b border-slate-700">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-5 h-5 text-accent shrink-0" />
          <span className="font-bold text-sm sm:text-base truncate">{title} — Flipbook PDF</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={pdfUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Buka Asli
          </a>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-600 transition"
            aria-label="Tutup Flipbook"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Konten Buku */}
      <div className="flex-1 bg-slate-800 rounded-b-2xl flex flex-col items-center justify-center p-4 overflow-hidden relative">
        {loading ? (
          <div className="text-white text-center space-y-2">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-accent" />
            <p className="text-sm font-semibold">Membuka halaman flipbook...</p>
          </div>
        ) : fallbackIframe ? (
          <iframe src={pdfUrl} title={title} className="w-full h-full rounded-xl bg-white" />
        ) : (
          <>
            <div
              className={`flex items-center justify-center gap-1 sm:gap-2 max-h-full transition-transform duration-200 ${
                flipDir === 'next' ? '-translate-x-2 opacity-90' : flipDir === 'prev' ? 'translate-x-2 opacity-90' : ''
              }`}
            >
              <div className="bg-white rounded-l-lg shadow-2xl overflow-hidden max-h-[72vh] flex items-center justify-center border-r border-slate-300">
                <canvas ref={leftCanvasRef} className="max-h-[72vh] w-auto object-contain" />
              </div>
              {leftPage + 1 <= numPages && (
                <div className="hidden md:flex bg-white rounded-r-lg shadow-2xl overflow-hidden max-h-[72vh] items-center justify-center">
                  <canvas ref={rightCanvasRef} className="max-h-[72vh] w-auto object-contain" />
                </div>
              )}
            </div>

            {/* Kontrol Navigasi Halaman */}
            <div className="mt-4 flex items-center gap-4 bg-slate-900/90 text-white px-4 py-2 rounded-full border border-slate-700">
              <button
                onClick={goPrev}
                disabled={leftPage <= 1}
                className="p-1.5 rounded-full hover:bg-slate-700 disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-xs sm:text-sm font-bold">
                Halaman {leftPage}
                {leftPage + 1 <= numPages ? `–${leftPage + 1}` : ''} dari {numPages}
              </span>
              <button
                onClick={goNext}
                disabled={leftPage + (window.innerWidth >= 768 ? 2 : 1) > numPages}
                className="p-1.5 rounded-full hover:bg-slate-700 disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
