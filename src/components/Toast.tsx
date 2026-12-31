import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem } from '../types';

interface ToastProps {
  toast: ToastItem | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const icon =
    toast.type === 'error' ? (
      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
    ) : toast.type === 'info' ? (
      <Info className="w-4 h-4 text-sky-400 shrink-0" />
    ) : (
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
    );

  return (
    <div
      id="toast-container"
      className="fixed inset-x-3 bottom-4 sm:left-auto sm:right-5 sm:bottom-5 z-[70] sm:max-w-sm modal-enter no-print"
      role="status"
      aria-live="polite"
    >
      <div className="bg-slate-900 text-white px-4 py-3 rounded-xl border border-slate-700 shadow-lg flex items-center gap-3 text-sm">
        {icon}
        <span className="leading-snug flex-1">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="text-slate-400 hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
