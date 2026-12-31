import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, LogOut, Plus, RotateCcw, ShieldCheck, Table2, Tags, Trash2, X } from 'lucide-react';
import { DEFAULT_SCRIPT_URL } from '../lib/constants';
import { getScriptUrlValidationError } from '../lib/utils';
import appsScriptSource from '../../google-apps-script/Code.gs?raw';

interface LoginModalProps {
  open: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  onLogout: () => void;
  onOpenManageCategories: () => void;
}

export function LoginModal({
  open,
  isAdmin,
  onClose,
  onLoginSuccess,
  onLogout,
  onOpenManageCategories,
}: LoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setUsername('');
      setPassword('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (username.trim() === 'admin' && password === '123') {
      onLoginSuccess();
    } else {
      setError('Username atau password salah.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
        className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-sm overflow-hidden modal-enter"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-sky-800" />
            <h3 id="login-modal-title" className="text-base font-bold text-slate-900">
              {isAdmin ? 'Panel Admin' : 'Login Admin'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal login"
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isAdmin ? (
          <div className="p-6 space-y-3 text-center">
            <p className="text-sm font-medium text-emerald-700 mb-4">
              Anda sedang masuk sebagai Admin.
            </p>
            <button
              type="button"
              onClick={onOpenManageCategories}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-sky-900 hover:bg-sky-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Tags className="w-4 h-4" />
              <span>Kelola Jenis Dokumentasi</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="admin"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white"
              />
            </div>
            {error && (
              <p className="text-xs font-medium text-rose-600" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 bg-sky-900 hover:bg-sky-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Masuk
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

interface ManageCategoriesModalProps {
  open: boolean;
  categories: string[];
  countsByCategory: Record<string, number>;
  onClose: () => void;
  onAdd: (name: string) => void;
  onRename: (index: number, newName: string) => void;
  onDelete: (index: number) => void;
}

export function ManageCategoriesModal({
  open,
  categories,
  countsByCategory,
  onClose,
  onAdd,
  onRename,
  onDelete,
}: ManageCategoriesModalProps) {
  const [newName, setNewName] = useState('');
  const [drafts, setDrafts] = useState<string[]>(categories);

  useEffect(() => {
    if (open) {
      setDrafts(categories);
      setNewName('');
    }
  }, [open, categories]);

  if (!open) return null;

  function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setNewName('');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-cat-title"
        className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden modal-enter"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Tags className="w-4 h-4 text-sky-800" />
            <h3 id="manage-cat-title" className="text-base font-bold text-slate-900">
              Edit Jenis Dokumentasi
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal kategori"
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              placeholder="Nama kategori baru..."
              className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 bg-sky-900 hover:bg-sky-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </form>

          <div className="space-y-2">
            {categories.map((cat, idx) => {
              const count = countsByCategory[cat] ?? 0;
              const draftVal = drafts[idx] ?? cat;
              const changed = draftVal.trim() !== '' && draftVal.trim() !== cat;

              return (
                <div
                  key={`${cat}-${idx}`}
                  className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <input
                    type="text"
                    value={draftVal}
                    onChange={(e) =>
                      setDrafts((prev) => {
                        const next = [...prev];
                        next[idx] = e.target.value;
                        return next;
                      })
                    }
                    className="flex-1 min-w-0 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                  />
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 px-1 shrink-0">
                    {count}
                  </span>
                  <button
                    type="button"
                    disabled={!changed}
                    onClick={() => onRename(idx, draftVal.trim())}
                    title="Simpan perubahan nama"
                    className="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={categories.length <= 1}
                    onClick={() => onDelete(idx)}
                    title={
                      count > 0
                        ? `Hapus (pindahkan ${count} foto ke kategori lain)`
                        : 'Hapus kategori'
                    }
                    className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white disabled:opacity-40 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Jika kategori yang masih berisi foto dihapus, fotonya otomatis dipindahkan ke kategori pertama yang tersisa.
          </p>
        </div>
      </div>
    </div>
  );
}

interface SheetConfigModalProps {
  open: boolean;
  scriptUrl: string;
  onClose: () => void;
  onSaveAndTest: (url: string) => Promise<void>;
  onResetDefault: () => Promise<void>;
}

export function SheetConfigModal({
  open,
  scriptUrl,
  onClose,
  onSaveAndTest,
  onResetDefault,
}: SheetConfigModalProps) {
  const [urlInput, setUrlInput] = useState(scriptUrl);
  const [error, setError] = useState('');
  const [copiedScript, setCopiedScript] = useState(false);

  useEffect(() => {
    if (open) {
      setUrlInput(scriptUrl);
      setError('');
      setCopiedScript(false);
    }
  }, [open, scriptUrl]);

  async function handleCopyScript() {
    try {
      await navigator.clipboard.writeText(appsScriptSource);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      setError('Gagal menyalin otomatis. Gunakan file google-apps-script/Code.gs.');
    }
  }

  if (!open) return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = urlInput.trim();
    const validationError = getScriptUrlValidationError(trimmed);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    await onSaveAndTest(trimmed);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-config-title"
        className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden modal-enter"
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Table2 className="w-5 h-5 text-sky-800 shrink-0" />
            <div className="min-w-0">
              <h3 id="sheet-config-title" className="text-sm sm:text-base font-bold text-slate-900 leading-tight truncate">
                Koneksi Google Spreadsheet
              </h3>
              <p className="text-xs text-slate-500 truncate">URL Web App Google Apps Script (/exec)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan sheet"
            className="w-9 h-9 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-6 space-y-4">
          <div>
            <label htmlFor="sheet-url-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              URL Web App
            </label>
            <input
              id="sheet-url-input"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={DEFAULT_SCRIPT_URL}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 focus:bg-white"
            />
            {error && (
              <p className="text-xs font-medium text-rose-600 mt-1.5" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-slate-800">Syarat agar terhubung:</p>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-sky-800 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedScript ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copiedScript ? 'Tersalin!' : 'Salin Code.gs'}</span>
              </button>
            </div>
            <div className="space-y-1">
              <p>1. Tempel <code className="font-mono text-sky-800">Code.gs</code> di Ekstensi → Apps Script pada Spreadsheet Anda.</p>
              <p>2. Jalankan fungsi <code className="font-mono text-sky-800">satupdatabase()</code> lalu izinkan akses.</p>
              <p>
                3. Deploy Web App dengan <strong>Execute as: Me</strong> &amp;{' '}
                <strong>Who has access: Anyone</strong>.
              </p>
              <p>4. Kosongkan URL jika ingin menggunakan mode lokal saja.</p>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2">
            <button
              type="button"
              onClick={onResetDefault}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none h-10 px-4 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 sm:flex-none h-10 px-4 text-sm font-semibold text-white bg-sky-900 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Simpan &amp; Tes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
