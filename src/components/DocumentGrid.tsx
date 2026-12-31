import { useState, type DragEvent } from 'react';
import { FolderOpen, ImageOff, Plus } from 'lucide-react';
import type { DocumentItem, GridColumns } from '../types';
import { formatDateIndo } from '../lib/utils';

interface DocumentGridProps {
  documents: DocumentItem[];
  columns: GridColumns;
  isLoading: boolean;
  draggedDocId: string | null;
  onDragStartDoc: (id: string) => void;
  onDragEndDoc: () => void;
  onReorderDocs: (sourceId: string, targetId: string) => void;
  onOpenDetail: (doc: DocumentItem) => void;
  onOpenInput: () => void;
  onPhotoError?: (photoUrl: string) => void;
}

export function DocumentGrid({
  documents,
  columns,
  isLoading,
  draggedDocId,
  onDragStartDoc,
  onDragEndDoc,
  onReorderDocs,
  onOpenDetail,
  onOpenInput,
  onPhotoError,
}: DocumentGridProps) {
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const gridColsClass =
    columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : columns === 4
        ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3';

  if (isLoading && documents.length === 0) {
    return (
      <div className={`grid ${gridColsClass} gap-3`}>
        {Array.from({ length: columns * 2 }).map((_, idx) => (
          <div
            key={idx}
            className="aspect-[4/3] rounded-xl bg-white border border-slate-200 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
          <FolderOpen className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-900">Belum ada dokumentasi</h3>
        <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
          Tidak ada foto dokumentasi pada kategori, bulan, atau pencarian ini.
        </p>
        <button
          type="button"
          onClick={onOpenInput}
          className="mt-5 inline-flex items-center gap-2 bg-sky-900 hover:bg-sky-800 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Input Dokumentasi Baru</span>
        </button>
      </div>
    );
  }

  function handleDragStart(e: DragEvent<HTMLButtonElement>, id: string) {
    onDragStartDoc(id);
    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', id);
      e.dataTransfer.effectAllowed = 'move';
    }
  }

  function handleDragOver(e: DragEvent<HTMLButtonElement>, targetId: string) {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    if (dragOverId !== targetId && draggedDocId !== targetId) {
      setDragOverId(targetId);
    }
  }

  function handleDrop(e: DragEvent<HTMLButtonElement>, targetId: string) {
    e.preventDefault();
    e.stopPropagation();
    setDragOverId(null);
    const sourceId = e.dataTransfer?.getData('text/plain') || draggedDocId;
    if (sourceId && sourceId !== targetId) {
      onReorderDocs(sourceId, targetId);
    }
  }

  return (
    <div className={`grid ${gridColsClass} gap-3`}>
      {documents.map((doc) => {
        const isDragging = draggedDocId === doc.id;
        const isOver = dragOverId === doc.id;
        const imgKey = `${doc.id}:${doc.photo}`;
        const hasError = !doc.photo ? true : Boolean(failedImages[imgKey]);

        return (
          <button
            key={doc.id}
            type="button"
            draggable
            onDragStart={(e) => handleDragStart(e, doc.id)}
            onDragEnd={() => {
              setDragOverId(null);
              onDragEndDoc();
            }}
            onDragOver={(e) => handleDragOver(e, doc.id)}
            onDragLeave={() => {
              if (dragOverId === doc.id) setDragOverId(null);
            }}
            onDrop={(e) => handleDrop(e, doc.id)}
            onClick={() => onOpenDetail(doc)}
            title="Klik untuk detail · Seret untuk atur urutan atau pindah kategori"
            className={`group relative text-left bg-white border rounded-xl overflow-hidden transition-all duration-150 cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isDragging
                ? 'opacity-45 border-sky-500 ring-2 ring-sky-500/40'
                : isOver
                  ? 'border-sky-600 ring-2 ring-sky-500 scale-[1.01]'
                  : 'border-slate-200 hover:border-sky-400'
            }`}
          >
            <div className="relative aspect-[4/3] bg-slate-50 flex items-center justify-center overflow-hidden pointer-events-none">
              {hasError ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-slate-100 text-slate-500">
                  <ImageOff className="w-7 h-7 mb-2 text-slate-400" />
                  <span className="text-xs font-medium text-slate-700 line-clamp-2">
                    {doc.title}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-1">
                    Foto gagal dimuat · tidak dihitung
                  </span>
                </div>
              ) : (
                <img
                  src={doc.photo}
                  alt={doc.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setFailedImages((prev) => ({
                      ...prev,
                      [imgKey]: true,
                    }));
                    onPhotoError?.(doc.photo);
                  }}
                  className="max-w-full max-h-full w-auto h-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                />
              )}

              {/* Subtle bottom hover scrim with accessible 4.5:1 contrast */}
              <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-slate-950/80 via-slate-950/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                <p className="text-xs font-semibold text-white truncate">{doc.title}</p>
                <p className="text-[11px] text-slate-200 truncate mt-0.5">
                  {formatDateIndo(doc.date)}
                  {doc.location && doc.location !== '-' ? ` · ${doc.location}` : ''}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
