import type { CategoryStyle } from '../types';

export const DEFAULT_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwErrXiRfP9x9dcm7LER5zvUKx4QRBk72wv_e39DBK18QO6sZKdXfIOJ8veWqDTTiNbaQ/exec';

export const SCRIPT_URL_STORAGE_KEY = 'dokumentasi_sampur_script_url_v1';
export const STORAGE_KEY = 'dokumentasi_sampur_data_v1';
export const CATEGORIES_KEY = 'dokumentasi_sampur_categories_v1';
export const ADMIN_STORAGE_KEY = 'sampur_admin_logged_in';

export const DEFAULT_CATEGORIES = [
  'Safety Talk',
  'Pengawasan',
  'KTA / TTA',
  'Dapur Mess',
];

export const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  'Safety Talk': 'Dokumentasi pengarahan keselamatan kerja harian dan briefing tim.',
  Pengawasan: 'Laporan inspeksi rutin, monitoring operasional, dan pengawasan lapangan.',
  'KTA / TTA': 'Catatan temuan Kondisi Tidak Aman (KTA) dan Tindakan Tidak Aman (TTA).',
  'Dapur Mess': 'Laporan kebersihan, kelayakan pangan, dan inspeksi fasilitas dapur mess.',
};

export function getCategoryStyle(category: string): CategoryStyle {
  switch (category) {
    case 'Safety Talk':
      return {
        iconKey: 'bullhorn',
        accentHex: '#d97706',
        iconColorClass: 'text-amber-600',
        softBgClass: 'bg-amber-50',
        textClass: 'text-amber-800',
        borderClass: 'border-amber-200',
      };
    case 'Pengawasan':
      return {
        iconKey: 'clipboard',
        accentHex: '#2563eb',
        iconColorClass: 'text-blue-600',
        softBgClass: 'bg-blue-50',
        textClass: 'text-blue-800',
        borderClass: 'border-blue-200',
      };
    case 'KTA / TTA':
      return {
        iconKey: 'warning',
        accentHex: '#dc2626',
        iconColorClass: 'text-rose-600',
        softBgClass: 'bg-rose-50',
        textClass: 'text-rose-800',
        borderClass: 'border-rose-200',
      };
    case 'Dapur Mess':
      return {
        iconKey: 'utensils',
        accentHex: '#059669',
        iconColorClass: 'text-emerald-600',
        softBgClass: 'bg-emerald-50',
        textClass: 'text-emerald-800',
        borderClass: 'border-emerald-200',
      };
    default:
      return {
        iconKey: 'file',
        accentHex: '#475569',
        iconColorClass: 'text-slate-600',
        softBgClass: 'bg-slate-100',
        textClass: 'text-slate-800',
        borderClass: 'border-slate-200',
      };
  }
}

export function getStatusTextClass(status: string): string {
  switch (status) {
    case 'Selesai':
    case 'Tersimpan':
      return 'text-emerald-700';
    case 'Proses':
    case 'Tersimpan Lokal':
      return 'text-amber-700';
    case 'Perlu Perhatian':
      return 'text-rose-700';
    default:
      return 'text-slate-600';
  }
}
