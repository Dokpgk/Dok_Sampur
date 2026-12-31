import { useEffect, useState } from 'react';
import { ArrowRightLeft, Expand, ImageOff, Loader2, Trash2, X } from 'lucide-react';
import type { DocumentItem } from '../types';
import { getStatusTextClass } from '../lib/constants';
import { formatDateIndo } from '../lib/utils';

interface DetailModalProps {
  doc: DocumentItem | null;
  categories: string[];
  isBusy: boolean;
  onClose: () => void;
  onOpenLightbox: (doc: DocumentItem) => void;
  onMoveCategory: (id: string, targetCategory: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function DetailModal({
  doc,
  categories,
  isBusy,
  onClose,
  onOpenLightbox,
  onMoveCategory,
  onDelete,
}: DetailModalProps) {
  const [targetCategory, setTargetCategory] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (doc) {
      setTargetCategory(doc.category);
      setConfirmDelete(false);
      setImgFailed(false);
    }
  }, [doc]);

  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
        className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden modal-enter"
      >
        <div className="relative bg-slate-950 shrink-0 flex items-center justify-center min-h-[200px]">
          {imgFailed ? (
            <div className="py-12 px-6 text-center text-slate-300 flex flex-col items-center">
              <ImageOff className="w-8 h-8 mb-2 text-slate-500" />
              <p className="text-sm font-medium">Gambar tidak dapat ditampilkan</p>
            </div>
          ) : (
            <img
              src={doc.photo}
              alt={doc.title}
              referrerPolicy="no-referrer"
              onClick={() => onOpenLightbox(doc)}
              onError={() => setImgFailed(true)}
              className="w-full max-h-[48vh] object-contain cursor-zoom-in"
            />
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {!imgFailed && (
            <button
              type="button"
              onClick={() => onOpenLightbox(doc)}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Expand className="w-3.5 h-3.5" />
              <span>Perbesar</span>
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div>
            <h3 id="detail-modal-title" className="text-lg font-bold text-slate-900 leading-snug">
              {doc.title}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{doc.category}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDateIndo(doc.date)}</span>
              <span aria-hidden="true">·</span>
              <span>{doc.location || '-'}</span>
              <span aria-hidden="true">·</span>
              <span>{doc.reporter || '-'}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${getStatusTextClass(doc.status)}`}>
                {doc.status}
              </span>
            </div>
          </div>

          {doc.description && (
            <p className="text-sm text-slate-600 leading-relaxed">{doc.description}</p>
          )}

          <div className="pt-4 border-t border-slate-100">
            <label
              htmlFor="detail-move-select"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-sky-700" />
              <span>Pindahkan ke Kategori Lain</span>
            </label>
            <div className="flex items-center gap-2">
              <select
                id="detail-move-select"
                value={targetCategory}
                onChange={(e) => setTargetCategory(e.target.value)}
                disabled={isBusy}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white transition-colors"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={isBusy || targetCategory === doc.category}
                onClick={() => onMoveCategory(doc.id, targetCategory)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-900 hover:bg-sky-800 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Pindahkan</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-rose-700">Hapus dokumentasi ini?</span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDelete(doc.id)}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Ya, Hapus
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-rose-700 bg-rose-50 hover:bg-rose-100 text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Hapus</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
