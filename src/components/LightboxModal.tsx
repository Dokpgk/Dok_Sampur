import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { DocumentItem } from '../types';
import { formatDateIndo } from '../lib/utils';

interface LightboxModalProps {
  items: DocumentItem[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

export function LightboxModal({
  items,
  activeIndex,
  onChangeIndex,
  onClose,
}: LightboxModalProps) {
  const [zoom, setZoom] = useState<1 | 1.5 | 2>(1);

  const isOpen = activeIndex >= 0 && activeIndex < items.length;
  const current = isOpen ? items[activeIndex] : null;
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < items.length - 1;

  useEffect(() => {
    setZoom(1);
  }, [activeIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft' && activeIndex > 0) {
        onChangeIndex(activeIndex - 1);
      } else if (e.key === 'ArrowRight' && activeIndex < items.length - 1) {
        onChangeIndex(activeIndex + 1);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, activeIndex, items.length, onChangeIndex]);

  if (!current) return null;

  function cycleZoom() {
    setZoom((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-6 bg-slate-950/92 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Pratinjau foto: ${current.title}`}
        className="w-full max-w-5xl max-h-[92dvh] flex flex-col bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl modal-enter"
      >
        <div className="flex items-center justify-between gap-3 px-3.5 sm:px-6 py-3 bg-slate-900 border-b border-slate-800 text-white">
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{current.title}</p>
            <p className="text-xs text-slate-400 truncate mt-0.5 tabular-nums">
              {current.category} · {formatDateIndo(current.date)} · {activeIndex + 1} / {items.length}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cycleZoom}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors cursor-pointer"
            >
              {zoom === 1 ? <ZoomIn className="w-3.5 h-3.5" /> : <ZoomOut className="w-3.5 h-3.5" />}
              <span className="font-mono tabular-nums">{zoom}x</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup lightbox"
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-auto flex items-center justify-center p-3 sm:p-6 bg-slate-950 min-h-[260px] sm:min-h-[320px]">
          {hasPrev && (
            <button
              type="button"
              onClick={() => onChangeIndex(activeIndex - 1)}
              aria-label="Foto sebelumnya"
              className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <img
            src={current.photo}
            alt={current.title}
            referrerPolicy="no-referrer"
            onClick={cycleZoom}
            style={{ transform: `scale(${zoom})` }}
            className={`max-h-[74dvh] w-auto max-w-full object-contain rounded-lg transition-transform duration-150 select-none ${
              zoom === 1 ? 'cursor-zoom-in' : 'cursor-zoom-out'
            }`}
          />

          {hasNext && (
            <button
              type="button"
              onClick={() => onChangeIndex(activeIndex + 1)}
              aria-label="Foto berikutnya"
              className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
