import { HardHat, Plus, RefreshCw, ShieldCheck, Table2 } from 'lucide-react';
import type { SyncTone } from '../types';

interface HeaderProps {
  syncLabel: string;
  syncTone: SyncTone;
  isSyncing: boolean;
  isAdmin: boolean;
  onSync: () => void;
  onOpenSheetConfig: () => void;
  onOpenLogin: () => void;
  onOpenInput: () => void;
}

export function Header({
  syncLabel,
  syncTone,
  isSyncing,
  isAdmin,
  onSync,
  onOpenSheetConfig,
  onOpenLogin,
  onOpenInput,
}: HeaderProps) {
  const syncTextColor =
    syncTone === 'online'
      ? 'text-emerald-200'
      : syncTone === 'syncing'
        ? 'text-amber-200'
        : syncTone === 'error'
          ? 'text-rose-200'
          : 'text-sky-100/90';

  return (
    <header className="sticky top-0 z-30 bg-sky-900 border-b border-sky-800 text-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          {/* Brand zone */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenLogin}
              title={isAdmin ? 'Panel Admin Aktif' : 'Klik untuk Login Admin'}
              className="w-10 h-10 rounded-xl bg-sky-700 hover:bg-sky-600 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              {isAdmin ? (
                <ShieldCheck className="w-5 h-5 text-emerald-300" />
              ) : (
                <HardHat className="w-5 h-5 text-amber-300" />
              )}
            </button>
            <div className="min-w-0">
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-left block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 rounded cursor-pointer"
              >
                <span className="block text-base font-bold tracking-tight text-white whitespace-nowrap truncate">
                  Dokumentasi Sampur
                </span>
              </button>
              <div className="hidden sm:flex items-center gap-2 text-[11px] text-sky-200 leading-none mt-1 whitespace-nowrap">
                <span>Pengawasan &amp; Operasional</span>
                <span aria-hidden="true">·</span>
                <span className={syncTextColor}>{syncLabel}</span>
                {isAdmin && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-200 font-semibold">Admin</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Actions zone */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSync}
              disabled={isSyncing}
              title="Sinkronkan data dari Google Sheets"
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg text-xs font-medium text-sky-50 bg-sky-800/80 hover:bg-sky-700 disabled:opacity-60 border border-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Sinkron</span>
            </button>

            <button
              type="button"
              onClick={onOpenSheetConfig}
              title="Pengaturan URL Google Sheets (Apps Script)"
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg text-xs font-medium text-sky-50 bg-sky-800/80 hover:bg-sky-700 border border-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <Table2 className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Sheet</span>
            </button>

            <button
              type="button"
              onClick={onOpenInput}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg text-xs sm:text-sm font-semibold text-sky-950 bg-amber-400 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/90"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Input Dokumentasi</span>
              <span className="sm:hidden">Input</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
