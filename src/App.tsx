import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Camera, Printer, Search } from 'lucide-react';
import type {
  DocumentItem,
  GridColumns,
  SyncTone,
  ToastItem,
  UploadedPhoto,
} from './types';
import {
  ADMIN_STORAGE_KEY,
  CATEGORIES_KEY,
  CATEGORY_DESCRIPTIONS,
  DEFAULT_CATEGORIES,
  DEFAULT_SCRIPT_URL,
  SCRIPT_URL_STORAGE_KEY,
  STORAGE_KEY,
} from './lib/constants';
import {
  formatDateIndo,
  hasDisplayablePhoto,
  normalizeDocRecord,
  normalizeMonthString,
} from './lib/utils';
import {
  addDocumentToSheet,
  deleteDocumentInSheet,
  listDocumentsFromSheet,
  moveDocumentInSheet,
} from './lib/sheetsApi';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DocumentGrid } from './components/DocumentGrid';
import { InputModal } from './components/InputModal';
import { DetailModal } from './components/DetailModal';
import { LightboxModal } from './components/LightboxModal';
import { PdfPreviewModal } from './components/PdfPreviewModal';
import { ConfirmActionModal } from './components/ConfirmActionModal';
import {
  LoginModal,
  ManageCategoriesModal,
  SheetConfigModal,
} from './components/AdminModals';
import { Toast } from './components/Toast';

interface PendingConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'primary' | 'danger';
  execute: () => Promise<void>;
}

function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeStorageRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage restriction
  }
}

function readInitialCategories(): string[] {
  try {
    const saved = safeStorageGet(CATEGORIES_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((c): c is string => typeof c === 'string' && c.trim() !== '');
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return [...DEFAULT_CATEGORIES];
}

function readInitialDocuments(): DocumentItem[] {
  try {
    const saved = safeStorageGet(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item) => {
            if (!item || typeof item !== 'object') return false;
            const rec = item as Record<string, unknown>;
            if (rec.isSample === true) return false;
            if (
              typeof rec.id === 'string' &&
              rec.id.trim().toLowerCase().startsWith('sample-')
            ) {
              return false;
            }
            return true;
          })
          .map((item, idx) => normalizeDocRecord(item, idx))
          .filter((doc) => hasDisplayablePhoto(doc));
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return [];
}

function readInitialScriptUrl(): string {
  const saved = safeStorageGet(SCRIPT_URL_STORAGE_KEY);
  if (saved !== null) return saved;
  return DEFAULT_SCRIPT_URL;
}

export default function App() {
  const [categories, setCategories] = useState<string[]>(readInitialCategories);
  const [documents, setDocuments] = useState<DocumentItem[]>(readInitialDocuments);
  const [scriptUrl, setScriptUrl] = useState<string>(readInitialScriptUrl);
  const [isAdmin, setIsAdmin] = useState<boolean>(
    () => safeStorageGet(ADMIN_STORAGE_KEY) === 'true'
  );

  const [currentCategory, setCurrentCategory] = useState<string>(
    () => readInitialCategories()[0] || DEFAULT_CATEGORIES[0]
  );
  const [gridCols, setGridCols] = useState<GridColumns>(3);
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [syncLabel, setSyncLabel] = useState<string>('Mode Lokal');
  const [syncTone, setSyncTone] = useState<SyncTone>('local');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [draggedDocId, setDraggedDocId] = useState<string | null>(null);
  const [failedPhotoUrls, setFailedPhotoUrls] = useState<Record<string, boolean>>({});

  // Modal states
  const [inputOpen, setInputOpen] = useState(false);
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [manageCategoriesOpen, setManageCategoriesOpen] = useState(false);
  const [sheetConfigOpen, setSheetConfigOpen] = useState(false);
  const [activeDetailId, setActiveDetailId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number>(-1);

  // Confirmation modal state
  const [confirmAction, setConfirmAction] = useState<PendingConfirmAction | null>(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);

  // Toast
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const initialSyncRanRef = useRef(false);

  const showToast = useCallback(
    (message: string, type: ToastItem['type'] = 'success') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, type });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3400);
    },
    []
  );

  // Persist categories
  useEffect(() => {
    safeStorageSet(CATEGORIES_KEY, JSON.stringify(categories));
  }, [categories]);

  // Persist documents locally
  useEffect(() => {
    const saved = safeStorageSet(STORAGE_KEY, JSON.stringify(documents));
    if (!saved) {
      showToast('Penyimpanan browser penuh. Hapus foto lama atau perkecil ukuran foto.', 'error');
    }
  }, [documents, showToast]);

  // Cleanup toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Keep currentCategory valid if categories change
  useEffect(() => {
    if (categories.length > 0 && !categories.includes(currentCategory)) {
      setCurrentCategory(categories[0]);
    }
  }, [categories, currentCategory]);

  const syncFromSheets = useCallback(
    async (urlToUse: string, showFeedback: boolean) => {
      const trimmedUrl = urlToUse.trim();
      if (!trimmedUrl) {
        setSyncLabel('Mode Lokal');
        setSyncTone('local');
        if (showFeedback) {
          showToast('URL Google Sheets kosong. Aplikasi berjalan dalam Mode Lokal.', 'info');
        }
        return;
      }

      setIsSyncing(true);
      setSyncLabel('Sinkronisasi...');
      setSyncTone('syncing');

      const result = await listDocumentsFromSheet(trimmedUrl);
      setIsSyncing(false);

      if (!result.ok) {
        setSyncLabel('Mode Lokal');
        setSyncTone('local');
        if (showFeedback) {
          showToast(result.error || 'Gagal sinkronisasi dengan Google Sheets.', 'error');
        }
        return;
      }

      const uploadedRemoteDocs = result.documents.filter((doc) => hasDisplayablePhoto(doc));

      if (uploadedRemoteDocs.length > 0) {
        setDocuments((prev) => {
          const remoteIds = new Set(uploadedRemoteDocs.map((d) => d.id));
          const unsyncedLocal = prev.filter(
            (d) =>
              d.status === 'Tersimpan Lokal' &&
              !remoteIds.has(d.id) &&
              hasDisplayablePhoto(d)
          );
          return [...unsyncedLocal, ...uploadedRemoteDocs];
        });
        setCategories((prev) => {
          const next = [...prev];
          uploadedRemoteDocs.forEach((doc) => {
            if (doc.category && !next.includes(doc.category)) {
              next.push(doc.category);
            }
          });
          return next;
        });
      } else {
        setDocuments((prev) =>
          prev.filter((d) => d.status === 'Tersimpan Lokal' && hasDisplayablePhoto(d))
        );
      }

      setFailedPhotoUrls({});
      setSyncLabel('Terhubung Sheets');
      setSyncTone('online');

      if (showFeedback) {
        showToast(
          `Sinkronisasi selesai (${uploadedRemoteDocs.length} foto upload dari Sheets).`,
          'success'
        );
      }
    },
    [showToast]
  );

  // Initial background sync once on mount
  useEffect(() => {
    if (initialSyncRanRef.current) return;
    initialSyncRanRef.current = true;
    void syncFromSheets(scriptUrl, false);
  }, [scriptUrl, syncFromSheets]);

  // Close ONLY the topmost modal on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      if (confirmAction) {
        if (!isConfirmBusy) setConfirmAction(null);
      } else if (lightboxIndex >= 0) {
        setLightboxIndex(-1);
      } else if (activeDetailId) {
        setActiveDetailId(null);
      } else if (pdfPreviewOpen) {
        setPdfPreviewOpen(false);
      } else if (manageCategoriesOpen) {
        setManageCategoriesOpen(false);
      } else if (sheetConfigOpen) {
        setSheetConfigOpen(false);
      } else if (loginOpen) {
        setLoginOpen(false);
      } else if (inputOpen) {
        setInputOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    confirmAction,
    isConfirmBusy,
    lightboxIndex,
    activeDetailId,
    pdfPreviewOpen,
    manageCategoriesOpen,
    sheetConfigOpen,
    loginOpen,
    inputOpen,
  ]);

  const handlePhotoError = useCallback((photoUrl: string) => {
    if (!photoUrl) return;
    setFailedPhotoUrls((prev) => (prev[photoUrl] ? prev : { ...prev, [photoUrl]: true }));
  }, []);

  // Derived counts, month options, and filtered list
  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    categories.forEach((cat) => {
      map[cat] = 0;
    });
    documents.forEach((doc) => {
      if (hasDisplayablePhoto(doc) && !failedPhotoUrls[doc.photo]) {
        map[doc.category] = (map[doc.category] ?? 0) + 1;
      }
    });
    return map;
  }, [categories, documents, failedPhotoUrls]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    documents.forEach((doc) => {
      if (!hasDisplayablePhoto(doc) || failedPhotoUrls[doc.photo]) return;
      const normalized = normalizeMonthString(doc.date);
      if (/^\d{4}-\d{2}$/.test(normalized)) {
        set.add(normalized);
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [documents, failedPhotoUrls]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (!hasDisplayablePhoto(doc)) return false;
      if (doc.category !== currentCategory) return false;
      const docMonth = normalizeMonthString(doc.date);
      if (selectedMonth && docMonth !== selectedMonth) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.location.toLowerCase().includes(q) ||
        doc.reporter.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q)
      );
    });
  }, [documents, currentCategory, selectedMonth, searchQuery]);

  const countableDocuments = useMemo(
    () => filteredDocuments.filter((doc) => !failedPhotoUrls[doc.photo]),
    [filteredDocuments, failedPhotoUrls]
  );

  const activeDetailDoc = useMemo(
    () => documents.find((d) => d.id === activeDetailId) ?? null,
    [documents, activeDetailId]
  );

  const monthHeaderText = useMemo(() => {
    const monthKey =
      selectedMonth ||
      (countableDocuments[0]?.date ? normalizeMonthString(countableDocuments[0].date) : '');
    const monthLabel = monthKey ? formatDateIndo(monthKey) : '';
    return monthLabel
      ? `Dokumentasi ${currentCategory} Bulan ${monthLabel}`
      : `Dokumentasi ${currentCategory}`;
  }, [currentCategory, selectedMonth, countableDocuments]);

  // Handlers
  async function handleInputSubmit(payload: {
    category: string;
    month: string;
    title: string;
    location: string;
    description: string;
    photos: UploadedPhoto[];
  }) {
    setIsSubmitting(true);
    const nowTs = Date.now();
    const addedDocs: DocumentItem[] = [];
    let localFallbackCount = 0;
    const monthLabel = formatDateIndo(payload.month);

    try {
      for (let i = 0; i < payload.photos.length; i++) {
        const photoItem = payload.photos[i];
        const newDoc: DocumentItem = {
          id: `doc-${nowTs}-${i}`,
          category: payload.category,
          title:
            payload.title ||
            (payload.photos.length > 1
              ? `${payload.category} - ${monthLabel} (${i + 1})`
              : `${payload.category} - ${monthLabel}`),
          date: payload.month,
          location: payload.location || 'Area Sampur',
          reporter: isAdmin ? 'Admin' : 'Pengguna',
          status: 'Tersimpan',
          description:
            payload.description || `Dokumentasi ${payload.category} periode ${monthLabel}.`,
          photo: photoItem.dataUrl,
        };

        if (scriptUrl.trim()) {
          const res = await addDocumentToSheet(scriptUrl.trim(), newDoc);
          if (res.ok) {
            if (res.photo) newDoc.photo = res.photo;
            if (res.queuedLocal) {
              newDoc.status = 'Tersimpan Lokal';
              localFallbackCount += 1;
            }
          } else {
            newDoc.status = 'Tersimpan Lokal';
            localFallbackCount += 1;
          }
        } else {
          newDoc.status = 'Tersimpan Lokal';
        }

        addedDocs.push(newDoc);
      }

      setDocuments((prev) => [...[...addedDocs].reverse(), ...prev]);
      setCurrentCategory(payload.category);
      setInputOpen(false);

      if (localFallbackCount > 0 && scriptUrl.trim()) {
        showToast(
          `${addedDocs.length} foto tersimpan lokal (${localFallbackCount} perlu sinkron ulang ke Sheets).`,
          'info'
        );
      } else {
        showToast(`${addedDocs.length} dokumentasi berhasil disimpan.`, 'success');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReorderDocs(sourceId: string, targetId: string) {
    setDocuments((prev) => {
      const fromIdx = prev.findIndex((d) => d.id === sourceId);
      const toIdx = prev.findIndex((d) => d.id === targetId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    showToast('Posisi foto diperbarui.', 'success');
  }

  function requestMoveCategory(doc: DocumentItem, targetCategory: string) {
    if (!targetCategory || doc.category === targetCategory) return;
    const oldCategory = doc.category;

    setConfirmAction({
      title: 'Pindahkan Kategori?',
      description: `Pindahkan "${doc.title}" dari "${oldCategory}" ke "${targetCategory}"?`,
      confirmLabel: 'Ya, Pindahkan',
      tone: 'primary',
      execute: async () => {
        setDocuments((prev) =>
          prev.map((d) => (d.id === doc.id ? { ...d, category: targetCategory } : d))
        );
        if (scriptUrl.trim()) {
          const res = await moveDocumentInSheet(scriptUrl.trim(), doc.id, targetCategory);
          if (!res.ok) {
            showToast(
              `Dipindahkan secara lokal, namun gagal di Sheets: ${res.error || 'tidak diketahui'}.`,
              'info'
            );
          } else {
            showToast(`Foto dipindahkan dari "${oldCategory}" ke "${targetCategory}".`, 'success');
          }
        } else {
          showToast(`Foto dipindahkan dari "${oldCategory}" ke "${targetCategory}".`, 'success');
        }
        setActiveDetailId(null);
      },
    });
  }

  function requestDeleteDocument(doc: DocumentItem) {
    setConfirmAction({
      title: 'Hapus Dokumentasi?',
      description: `Hapus "${doc.title}"? Data juga akan dihapus dari Google Sheets jika terhubung.`,
      confirmLabel: 'Ya, Hapus',
      tone: 'danger',
      execute: async () => {
        setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
        if (scriptUrl.trim()) {
          const res = await deleteDocumentInSheet(scriptUrl.trim(), doc.id);
          if (!res.ok) {
            showToast(
              `Dihapus lokal, namun gagal di Sheets: ${res.error || 'tidak diketahui'}.`,
              'info'
            );
          } else {
            showToast('Dokumentasi telah dihapus.', 'info');
          }
        } else {
          showToast('Dokumentasi telah dihapus.', 'info');
        }
        setActiveDetailId(null);
        setLightboxIndex(-1);
      },
    });
  }

  async function handleConfirmExecute() {
    if (!confirmAction) return;
    setIsConfirmBusy(true);
    try {
      await confirmAction.execute();
      setConfirmAction(null);
    } finally {
      setIsConfirmBusy(false);
    }
  }

  function handleDropDocumentOnCategory(docId: string, targetCategory: string) {
    const doc = documents.find((d) => d.id === docId);
    if (!doc) return;
    requestMoveCategory(doc, targetCategory);
  }

  function handleOpenLightboxFromDetail(doc: DocumentItem) {
    const idx = filteredDocuments.findIndex((item) => item.id === doc.id);
    if (idx >= 0) {
      setLightboxIndex(idx);
    }
  }

  function handleAddCategory(name: string) {
    if (categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      showToast('Kategori tersebut sudah ada.', 'error');
      return;
    }
    setCategories((prev) => [...prev, name]);
    showToast(`Kategori "${name}" ditambahkan.`, 'success');
  }

  function handleRenameCategory(index: number, newName: string) {
    const oldName = categories[index];
    if (!oldName || !newName || oldName === newName) return;
    if (categories.some((c, i) => i !== index && c.toLowerCase() === newName.toLowerCase())) {
      showToast('Nama kategori tersebut sudah digunakan.', 'error');
      return;
    }
    setCategories((prev) => prev.map((c, i) => (i === index ? newName : c)));
    setDocuments((prev) =>
      prev.map((d) => (d.category === oldName ? { ...d, category: newName } : d))
    );
    if (currentCategory === oldName) {
      setCurrentCategory(newName);
    }
    showToast(`"${oldName}" diubah menjadi "${newName}".`, 'success');
  }

  function handleDeleteCategory(index: number) {
    if (categories.length <= 1) {
      showToast('Minimal harus ada 1 kategori.', 'error');
      return;
    }
    const removed = categories[index];
    const remaining = categories.filter((_, i) => i !== index);
    const fallbackCategory = remaining[0];

    setCategories(remaining);
    setDocuments((prev) =>
      prev.map((d) => (d.category === removed ? { ...d, category: fallbackCategory } : d))
    );
    if (currentCategory === removed) {
      setCurrentCategory(fallbackCategory);
    }
    showToast(
      `Kategori "${removed}" dihapus. Foto yang ada dipindahkan ke "${fallbackCategory}".`,
      'info'
    );
  }

  async function handleSaveSheetUrl(nextUrl: string) {
    setScriptUrl(nextUrl);
    safeStorageSet(SCRIPT_URL_STORAGE_KEY, nextUrl);
    setSheetConfigOpen(false);
    await syncFromSheets(nextUrl, true);
  }

  async function handleResetSheetUrl() {
    setScriptUrl(DEFAULT_SCRIPT_URL);
    safeStorageRemove(SCRIPT_URL_STORAGE_KEY);
    setSheetConfigOpen(false);
    await syncFromSheets(DEFAULT_SCRIPT_URL, true);
  }

  function handleLoginSuccess() {
    setIsAdmin(true);
    safeStorageSet(ADMIN_STORAGE_KEY, 'true');
    setLoginOpen(false);
    showToast('Login berhasil. Selamat datang, Admin.', 'success');
  }

  function handleLogout() {
    setIsAdmin(false);
    safeStorageRemove(ADMIN_STORAGE_KEY);
    setLoginOpen(false);
    setManageCategoriesOpen(false);
    showToast('Anda telah logout dari mode Admin.', 'info');
  }

  return (
    <>
      <div id="app-shell" className="min-h-screen flex flex-col">
        <Header
          syncLabel={syncLabel}
          syncTone={syncTone}
          isSyncing={isSyncing}
          isAdmin={isAdmin}
          onSync={() => void syncFromSheets(scriptUrl, true)}
          onOpenSheetConfig={() => setSheetConfigOpen(true)}
          onOpenLogin={() => setLoginOpen(true)}
          onOpenInput={() => setInputOpen(true)}
        />

        <div className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-col lg:flex-row gap-3.5 sm:gap-5 items-start">
            <Sidebar
              categories={categories}
              countsByCategory={countsByCategory}
              currentCategory={currentCategory}
              isAdmin={isAdmin}
              onSelectCategory={(cat) => setCurrentCategory(cat)}
              onDropDocumentOnCategory={handleDropDocumentOnCategory}
              onOpenManageCategories={() => {
                if (!isAdmin) {
                  showToast('Silakan login sebagai Admin terlebih dahulu.', 'error');
                  setLoginOpen(true);
                  return;
                }
                setManageCategoriesOpen(true);
              }}
              onOpenLogin={() => setLoginOpen(true)}
              draggedDocId={draggedDocId}
            />

            <main className="flex-1 w-full min-w-0 space-y-3.5 sm:space-y-4">
              {/* Workspace Toolbar */}
              <section className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
                <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="min-w-0">
                    <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">
                      {currentCategory}
                    </h1>
                    {CATEGORY_DESCRIPTIONS[currentCategory] && (
                      <p className="hidden sm:block text-xs text-slate-500 mt-0.5 leading-relaxed">
                        {CATEGORY_DESCRIPTIONS[currentCategory]}
                      </p>
                    )}
                  </div>
                  <p className="text-xs font-mono text-slate-500 tabular-nums shrink-0 whitespace-nowrap">
                    {countableDocuments.length} foto
                    <span className="hidden sm:inline"> ditampilkan</span>
                  </p>
                </div>

                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="inline-flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0 h-10"
                      role="group"
                      aria-label="Jumlah kolom foto"
                    >
                      {([2, 3, 4] as GridColumns[]).map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setGridCols(col)}
                          className={`w-7 h-full rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                            gridCols === col
                              ? 'bg-sky-900 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {col}
                        </button>
                      ))}
                    </div>

                    <label className="flex-1 md:flex-none min-w-0 inline-flex items-center gap-1.5 h-10 px-2.5 sm:px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus-within:ring-2 focus-within:ring-sky-500/30 focus-within:border-sky-500">
                      <Calendar className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                      <span className="sr-only">Filter bulan</span>
                      <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="w-full min-w-0 bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer pr-1 truncate"
                      >
                        <option value="">Semua Bulan</option>
                        {monthOptions.map((m) => (
                          <option key={m} value={m}>
                            {formatDateIndo(m)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        if (countableDocuments.length === 0) {
                          showToast('Tidak ada foto valid untuk dicetak atau disimpan PDF.', 'info');
                          return;
                        }
                        setPdfPreviewOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 h-10 px-3 sm:px-3.5 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span className="sm:hidden">PDF</span>
                      <span className="hidden sm:inline">Cetak / PDF</span>
                    </button>
                  </div>

                  <div className="relative w-full md:w-56 lg:w-64 shrink-0">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari judul, lokasi, pelapor..."
                      className="w-full h-10 pl-8 pr-3 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-[13px] text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>
                </div>
              </section>

              {countableDocuments.length > 0 && (
                <div className="flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-sky-900 text-white">
                  <Camera className="w-4 h-4 text-amber-300 shrink-0" />
                  <h2 className="text-xs sm:text-sm font-semibold truncate">{monthHeaderText}</h2>
                </div>
              )}

              <DocumentGrid
                documents={filteredDocuments}
                columns={gridCols}
                isLoading={isSyncing}
                draggedDocId={draggedDocId}
                onDragStartDoc={(id) => setDraggedDocId(id)}
                onDragEndDoc={() => setDraggedDocId(null)}
                onReorderDocs={handleReorderDocs}
                onOpenDetail={(doc) => setActiveDetailId(doc.id)}
                onOpenInput={() => setInputOpen(true)}
                onPhotoError={handlePhotoError}
              />
            </main>
          </div>
        </div>
      </div>

      {/* Modals */}
      <InputModal
        open={inputOpen}
        categories={categories}
        defaultCategory={currentCategory}
        isSubmitting={isSubmitting}
        onClose={() => setInputOpen(false)}
        onSubmit={handleInputSubmit}
        onNotify={showToast}
      />

      <DetailModal
        doc={activeDetailDoc}
        categories={categories}
        isBusy={isConfirmBusy}
        onClose={() => setActiveDetailId(null)}
        onOpenLightbox={handleOpenLightboxFromDetail}
        onRequestMoveCategory={requestMoveCategory}
        onRequestDelete={requestDeleteDocument}
      />

      <LightboxModal
        items={filteredDocuments}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(-1)}
      />

      <PdfPreviewModal
        open={pdfPreviewOpen}
        documents={countableDocuments}
        title={monthHeaderText}
        categoryName={currentCategory}
        columns={gridCols}
        onChangeColumns={setGridCols}
        onClose={() => setPdfPreviewOpen(false)}
        onNotify={showToast}
      />

      <LoginModal
        open={loginOpen}
        isAdmin={isAdmin}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
        onOpenManageCategories={() => {
          setLoginOpen(false);
          setManageCategoriesOpen(true);
        }}
      />

      <ManageCategoriesModal
        open={manageCategoriesOpen}
        categories={categories}
        countsByCategory={countsByCategory}
        onClose={() => setManageCategoriesOpen(false)}
        onAdd={handleAddCategory}
        onRename={handleRenameCategory}
        onDelete={handleDeleteCategory}
      />

      <SheetConfigModal
        open={sheetConfigOpen}
        scriptUrl={scriptUrl}
        onClose={() => setSheetConfigOpen(false)}
        onSaveAndTest={handleSaveSheetUrl}
        onResetDefault={handleResetSheetUrl}
      />

      <ConfirmActionModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ''}
        description={confirmAction?.description ?? ''}
        confirmLabel={confirmAction?.confirmLabel ?? 'Konfirmasi'}
        tone={confirmAction?.tone ?? 'primary'}
        isBusy={isConfirmBusy}
        onConfirm={() => void handleConfirmExecute()}
        onCancel={() => {
          if (!isConfirmBusy) setConfirmAction(null);
        }}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
