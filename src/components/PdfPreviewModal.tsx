import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, ImageOff, Loader2, Printer, X } from 'lucide-react';
import type { DocumentItem, GridColumns } from '../types';
import { buildPdfPages, exportPagesToPdf } from '../lib/pdfExport';
import { hasDisplayablePhoto } from '../lib/utils';

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1121;

interface PdfPreviewModalProps {
  open: boolean;
  documents: DocumentItem[];
  title: string;
  categoryName: string;
  columns: GridColumns;
  onChangeColumns: (cols: GridColumns) => void;
  onClose: () => void;
  onNotify: (message: string, type: 'success' | 'info' | 'error') => void;
}

export function PdfPreviewModal({
  open,
  documents,
  title,
  categoryName,
  columns,
  onChangeColumns,
  onClose,
  onNotify,
}: PdfPreviewModalProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});
  const [previewScale, setPreviewScale] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const node = scrollRef.current;
    if (!node) return;

    const updateScale = () => {
      const style = window.getComputedStyle(node);
      const padX =
        (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const availableWidth = Math.max(240, node.clientWidth - padX);
      setPreviewScale(
        availableWidth < A4_WIDTH_PX ? Math.max(0.32, availableWidth / A4_WIDTH_PX) : 1
      );
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(node);
    return () => ro.disconnect();
  }, [open]);

  const validDocuments = useMemo(
    () => documents.filter((doc) => hasDisplayablePhoto(doc) && !failedImgs[`${doc.id}:${doc.photo}`]),
    [documents, failedImgs]
  );

  const pages = useMemo(
    () => buildPdfPages(validDocuments, columns),
    [validDocuments, columns]
  );

  if (!open) return null;

  async function handleDownloadPdf() {
    setIsExporting(true);
    const result = await exportPagesToPdf(
      pages,
      title,
      validDocuments.length,
      categoryName,
      columns
    );
    setIsExporting(false);

    if (result.ok) {
      if (result.skippedCorsCount > 0) {
        onNotify(
          `PDF tersimpan. ${result.skippedCorsCount} foto eksternal diblokir CORS — gunakan tombol Cetak jika diperlukan.`,
          'info'
        );
      } else {
        onNotify('File PDF A4 berhasil diunduh.', 'success');
      }
    } else {
      onNotify(result.error || 'Gagal membuat PDF, silakan gunakan tombol Cetak.', 'error');
    }
  }

  function handlePrint() {
    document.body.classList.add('printing-preview');
    const cleanup = () => {
      document.body.classList.remove('printing-preview');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);

    window.setTimeout(() => {
      try {
        window.focus();
        window.print();
      } catch {
        cleanup();
        onNotify('Gagal membuka dialog cetak.', 'error');
      }
      window.setTimeout(cleanup, 3000);
    }, 100);
  }

  return (
    <div
      id="pdf-preview-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isExporting) onClose();
      }}
    >
      <div
        id="pdf-preview-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-preview-title"
        className="bg-slate-200 border border-slate-300 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden modal-enter"
      >
        <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 px-4 sm:px-5 py-3 sm:py-3.5 bg-white border-b border-slate-200">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileText className="w-5 h-5 text-rose-600 shrink-0" />
              <div className="min-w-0">
                <h3 id="pdf-preview-title" className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  Pratinjau PDF (A4)
                </h3>
                <p className="text-xs text-slate-500 tabular-nums truncate">
                  {validDocuments.length} foto · {pages.length} lembar · {columns} kolom
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau PDF"
              className="sm:hidden w-9 h-9 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 justify-between sm:justify-end">
            <div className="inline-flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg border border-slate-200 h-9 sm:h-10 shrink-0">
              {([2, 3, 4] as GridColumns[]).map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => onChangeColumns(col)}
                  className={`w-7 h-full rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    columns === col
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isExporting || pages.length === 0}
                className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-10 px-3 sm:px-3.5 rounded-lg text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isExporting ? 'Proses...' : 'Simpan PDF'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                disabled={pages.length === 0}
                className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-10 px-3 sm:px-3.5 rounded-lg text-xs sm:text-sm font-semibold text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pratinjau PDF"
                className="hidden sm:flex w-10 h-10 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div
          id="pdf-preview-scroll"
          ref={scrollRef}
          className="flex-1 overflow-auto p-3 sm:p-6 bg-slate-300/70"
        >
          <div id="pdf-preview-pages" className="flex flex-col items-center gap-4 sm:gap-6">
            {pages.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 sm:p-10 text-center text-sm text-slate-500">
                Tidak ada foto untuk dipratinjau pada filter saat ini.
              </div>
            ) : (
              pages.map((page, pageIdx) => (
                <div
                  key={page.pageNumber}
                  className="a4-sheet-wrapper shrink-0 overflow-hidden shadow-lg"
                  style={{
                    width: `${Math.round(A4_WIDTH_PX * previewScale)}px`,
                    height: `${Math.round(A4_HEIGHT_PX * previewScale)}px`,
                  }}
                >
                  <div
                    className="a4-sheet bg-white border border-slate-300 flex flex-col overflow-hidden"
                    style={{
                      width: '210mm',
                      height: '296.5mm',
                      padding: '9mm',
                      boxSizing: 'border-box',
                      transform: `scale(${previewScale})`,
                      transformOrigin: 'top left',
                    }}
                  >
                    <div
                      className={`shrink-0 flex items-end justify-between border-b border-slate-300 ${
                        pageIdx === 0 ? 'pb-2 mb-3.5 border-b-2' : 'pb-1.5 mb-3'
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <h4
                          className={`font-bold text-slate-900 leading-tight truncate ${
                            pageIdx === 0 ? 'text-[15px]' : 'text-[11px]'
                          }`}
                        >
                          {title}
                        </h4>
                        {pageIdx === 0 && (
                          <p className="text-[9.5px] text-slate-500 mt-0.5 tabular-nums">
                            Total: {validDocuments.length} foto · Layout Kertas A4: {columns} Kolom
                          </p>
                        )}
                      </div>
                      <span className="text-[9.5px] font-mono font-semibold text-slate-600 whitespace-nowrap tabular-nums">
                        Hal {page.pageNumber} / {page.totalPages}
                      </span>
                    </div>

                    <div
                      className="flex-1 min-h-0 grid"
                      style={{
                        gridTemplateColumns: `repeat(${page.cols}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${page.rows}, minmax(0, 1fr))`,
                        gap: `${page.gapMm}mm`,
                      }}
                    >
                      {page.items.map((doc) => {
                        const imgKey = `${doc.id}:${doc.photo}`;
                        return (
                          <div
                            key={doc.id}
                            className="w-full h-full bg-slate-50 border border-slate-200 rounded flex items-center justify-center overflow-hidden p-1"
                          >
                            {failedImgs[imgKey] ? (
                              <div className="text-center text-slate-400 p-2 flex flex-col items-center">
                                <ImageOff className="w-5 h-5 mb-1" />
                                <span className="text-[9px] text-slate-500 line-clamp-2">
                                  {doc.title}
                                </span>
                              </div>
                            ) : (
                              <img
                                src={doc.photo}
                                alt={doc.title}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImgs((prev) => ({
                                    ...prev,
                                    [imgKey]: true,
                                  }))
                                }
                                className="max-w-full max-h-full w-auto h-auto object-contain"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
