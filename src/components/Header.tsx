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
    <header className="sticky top-0 z-30 bg-sky-900 border-b border-sky-800 text-white">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2.5 sm:gap-6 h-14 sm:h-16">
          {/* Brand zone */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenLogin}
              title={isAdmin ? 'Panel Admin Aktif' : 'Klik untuk Login Admin'}
              aria-label={isAdmin ? 'Panel Admin Aktif' : 'Login Admin'}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-sky-800 hover:bg-sky-700 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              {isAdmin ? (
                <ShieldCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-emerald-300" />
              ) : (
                <HardHat className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-amber-300" />
              )}
            </button>
            <div className="min-w-0">
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-left block max-w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 rounded cursor-pointer"
              >
                <span className="block text-[15px] sm:text-base font-bold tracking-tight text-white whitespace-nowrap truncate leading-tight">
                  Dokumentasi Sampur
                </span>
              </button>
              <div className="flex items-center gap-1.5 text-[11px] text-sky-200 leading-none mt-1 whitespace-nowrap truncate">
                <span className="hidden sm:inline">Pengawasan &amp; Operasional</span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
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
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onSync}
              disabled={isSyncing}
              aria-label="Sinkronkan data dari Google Sheets"
              title="Sinkronkan data dari Google Sheets"
              className="inline-flex items-center justify-center gap-1.5 w-10 h-10 sm:w-auto sm:px-3 rounded-lg text-xs font-medium text-sky-50 bg-sky-800/80 hover:bg-sky-700 disabled:opacity-60 border border-sky-700/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <RefreshCw className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Sinkron</span>
            </button>

            <button
              type="button"
              onClick={onOpenSheetConfig}
              aria-label="Pengaturan Google Sheets"
              title="Pengaturan URL Google Sheets (Apps Script)"
              className="inline-flex items-center justify-center gap-1.5 w-10 h-10 sm:w-auto sm:px-3 rounded-lg text-xs font-medium text-sky-50 bg-sky-800/80 hover:bg-sky-700 border border-sky-700/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <Table2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden lg:inline">Sheet</span>
            </button>

            <button
              type="button"
              onClick={onOpenInput}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-semibold text-sky-950 bg-amber-400 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/90"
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
