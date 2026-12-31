import type { CategoryStyle, DocumentItem } from '../types';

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

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates an inline SVG data URL for fallback/sample cards so the app never
 * relies on fragile external placeholder domains.
 */
export function buildPlaceholderSvgDataUrl(
  label: string,
  subtitle: string,
  accentHex: string
): string {
  const safeLabel = escapeXml(label.slice(0, 32));
  const safeSub = escapeXml(subtitle.slice(0, 48));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${accentHex}" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="${accentHex}" stop-opacity="0.04"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="#f8fafc"/>
    <rect width="800" height="600" fill="url(#g)"/>
    <rect x="36" y="36" width="728" height="528" rx="20" fill="none" stroke="${accentHex}" stroke-opacity="0.24" stroke-width="2" stroke-dasharray="10 8"/>
    <rect x="360" y="210" width="80" height="80" rx="20" fill="${accentHex}" fill-opacity="0.12"/>
    <path d="M380 264l14-18 10 12 8-10 12 16z" fill="${accentHex}" fill-opacity="0.8"/>
    <circle cx="390" cy="236" r="6" fill="${accentHex}" fill-opacity="0.8"/>
    <text x="400" y="336" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="28" font-weight="700" fill="#0f172a">${safeLabel}</text>
    <text x="400" y="370" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="16" font-weight="500" fill="#64748b">${safeSub}</text>
    <text x="400" y="408" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" fill="${accentHex}">Contoh lokal · Input foto untuk mengganti</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_DOCUMENTS: DocumentItem[] = [
  {
    id: 'sample-1',
    category: 'Safety Talk',
    title: 'Safety Talk Pagi Shift 1 - Penggunaan APD',
    date: '2026-12',
    location: 'Area Kumpul Utama Sampur',
    reporter: 'Budi Santoso',
    status: 'Selesai',
    description:
      'Briefing keselamatan kerja pagi membahas pentingnya kepatuhan penggunaan helm, sepatu safety, dan rompi reflektif di area operasional.',
    photo: buildPlaceholderSvgDataUrl(
      'Safety Talk',
      'Briefing Pagi Shift 1 - Penggunaan APD',
      '#d97706'
    ),
    isSample: true,
  },
  {
    id: 'sample-2',
    category: 'Pengawasan',
    title: 'Inspeksi Rutin Jalur Hauling & Rambu',
    date: '2026-12',
    location: 'Jalur Hauling KM 02',
    reporter: 'Andi Wijaya',
    status: 'Selesai',
    description:
      'Pengawasan kondisi jalan tambang pasca hujan. Drainase berfungsi baik dan rambu batas kecepatan terlihat jelas.',
    photo: buildPlaceholderSvgDataUrl(
      'Pengawasan',
      'Inspeksi Rutin Jalur Hauling & Rambu',
      '#2563eb'
    ),
    isSample: true,
  },
  {
    id: 'sample-3',
    category: 'KTA / TTA',
    title: 'Temuan Kabel Listrik Terkelupas di Workshop',
    date: '2026-12',
    location: 'Workshop Mekanik',
    reporter: 'Rizal Pratama',
    status: 'Proses',
    description:
      'Ditemukan Kondisi Tidak Aman (KTA) berupa isolasi kabel rol yang terkelupas.',
    photo: buildPlaceholderSvgDataUrl(
      'KTA / TTA',
      'Temuan Kabel Listrik Terkelupas',
      '#dc2626'
    ),
    isSample: true,
  },
  {
    id: 'sample-4',
    category: 'Dapur Mess',
    title: 'Inspeksi Kebersihan & Higienitas Dapur Mess',
    date: '2026-12',
    location: 'Dapur Mess Karyawan',
    reporter: 'Siti Aminah',
    status: 'Selesai',
    description:
      'Pengecekan kebersihan peralatan masak, penyimpanan bahan makanan, serta APAR.',
    photo: buildPlaceholderSvgDataUrl(
      'Dapur Mess',
      'Inspeksi Kebersihan & Higienitas Dapur',
      '#059669'
    ),
    isSample: true,
  },
];
