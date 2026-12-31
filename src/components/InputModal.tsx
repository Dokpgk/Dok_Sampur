import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { ImagePlus, Loader2, Save, Trash2, X } from 'lucide-react';
import type { UploadedPhoto } from '../types';
import { compressImageFile, formatFileSize, getCurrentMonthValue } from '../lib/utils';

interface InputModalProps {
  open: boolean;
  categories: string[];
  defaultCategory: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    category: string;
    month: string;
    title: string;
    location: string;
    description: string;
    photos: UploadedPhoto[];
  }) => Promise<void>;
  onNotify: (message: string, type: 'success' | 'info' | 'error') => void;
}

export function InputModal({
  open,
  categories,
  defaultCategory,
  isSubmitting,
  onClose,
  onSubmit,
  onNotify,
}: InputModalProps) {
  const [category, setCategory] = useState(defaultCategory || categories[0] || '');
  const [month, setMonth] = useState(getCurrentMonthValue());
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setCategory(categories.includes(defaultCategory) ? defaultCategory : categories[0] || '');
      setMonth(getCurrentMonthValue());
      setValidationError(null);
    }
  }, [open, defaultCategory, categories]);

  if (!open) return null;

  async function processFiles(fileList: File[]) {
    const imageFiles = fileList.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      onNotify('Silakan pilih file gambar (PNG, JPG, JPEG, atau WebP).', 'error');
      return;
    }

    setIsCompressing(true);
    setValidationError(null);
    let totalOrig = 0;
    let totalComp = 0;
    const nextPhotos: UploadedPhoto[] = [];

    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      const result = await compressImageFile(file);
      if (result) {
        totalOrig += result.originalSize;
        totalComp += result.compressedSize;
        nextPhotos.push({
          id: `up-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          dataUrl: result.dataUrl,
          name: file.name,
          originalSize: result.originalSize,
          compressedSize: result.compressedSize,
        });
      }
    }

    setPhotos((prev) => [...prev, ...nextPhotos]);
    setIsCompressing(false);

    if (nextPhotos.length > 0) {
      onNotify(
        `Kompresi selesai: ${formatFileSize(totalOrig)} → ${formatFileSize(totalComp)}`,
        'success'
      );
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      await processFiles(files);
    }
    e.target.value = '';
  }

  async function handleDropFiles(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingFiles(false);
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) {
      await processFiles(files);
    }
  }

  function removePhoto(id: string) {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!category) {
      setValidationError('Pilih kategori dokumentasi terlebih dahulu.');
      return;
    }
    if (!month) {
      setValidationError('Pilih bulan dokumentasi terlebih dahulu.');
      return;
    }
    if (photos.length === 0) {
      setValidationError('Tambahkan minimal 1 foto dokumentasi sebelum menyimpan.');
      return;
    }

    setValidationError(null);
    await onSubmit({
      category,
      month,
      title: title.trim(),
      location: location.trim(),
      description: description.trim(),
      photos,
    });

    setTitle('');
    setLocation('');
    setDescription('');
    setPhotos([]);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="input-modal-title"
        className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden modal-enter"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200">
          <h3 id="input-modal-title" className="text-base font-bold text-slate-900">
            Input Dokumentasi
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup modal input"
            className="w-9 h-9 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="input-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kategori <span className="text-rose-500">*</span>
              </label>
              <select
                id="input-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white transition-colors"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="input-month" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Bulan <span className="text-rose-500">*</span>
              </label>
              <input
                id="input-month"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="input-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Judul <span className="text-slate-400 font-normal">(opsional)</span>
              </label>
              <input
                id="input-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Otomatis sesuai kategori & bulan"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label htmlFor="input-location" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Lokasi <span className="text-slate-400 font-normal">(opsional)</span>
              </label>
              <input
                id="input-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Area Sampur"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label htmlFor="input-description" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan <span className="text-slate-400 font-normal">(opsional)</span>
            </label>
            <textarea
              id="input-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkasan kegiatan atau temuan lapangan..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white transition-colors resize-none"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Foto Dokumentasi (Bisa Pilih Banyak) <span className="text-rose-500">*</span>
            </span>

            <input
              ref={fileInputRef}
              id="doc-photo-input"
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="sr-only"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFiles(true);
              }}
              onDragLeave={() => setIsDraggingFiles(false)}
              onDrop={handleDropFiles}
              className={`rounded-xl border-2 border-dashed p-5 transition-colors ${
                isDraggingFiles
                  ? 'border-sky-500 bg-sky-50/70'
                  : 'border-slate-300 bg-slate-50/70 hover:border-sky-400'
              }`}
            >
              {photos.length === 0 ? (
                <div className="text-center py-2">
                  <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-sky-700 flex items-center justify-center mx-auto mb-3">
                    {isCompressing ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-5 h-5" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isCompressing}
                    className="text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                  >
                    {isCompressing ? 'Mengompresi foto...' : 'Pilih foto dari perangkat'}
                  </button>
                  <p className="text-xs text-slate-500 mt-1">
                    atau seret gambar ke sini · PNG, JPG, JPEG (kompresi otomatis)
                  </p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-slate-700 tabular-nums">
                      {photos.length} foto dipilih
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isCompressing}
                        className="text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                      >
                        + Tambah lagi
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotos([])}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                      >
                        Hapus semua
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 bg-white"
                      >
                        <img
                          src={photo.dataUrl}
                          alt={photo.name}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(photo.id)}
                          aria-label={`Hapus ${photo.name}`}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                        <span className="absolute inset-x-0 bottom-0 bg-slate-900/75 text-white text-[10px] font-mono tabular-nums px-1.5 py-0.5 truncate">
                          {formatFileSize(photo.compressedSize)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {validationError && (
            <p className="text-xs font-medium text-rose-600" role="alert">
              {validationError}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 px-4 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isCompressing}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-sky-900 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Dokumentasi'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
