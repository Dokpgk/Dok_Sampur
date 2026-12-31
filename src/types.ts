export type GridColumns = 2 | 3 | 4;

export interface DocumentItem {
  id: string;
  category: string;
  title: string;
  date: string; // normalized YYYY-MM when possible
  location: string;
  reporter: string;
  status: string;
  description: string;
  photo: string;
  isSample?: boolean;
}

export interface UploadedPhoto {
  id: string;
  dataUrl: string;
  name: string;
  originalSize: number;
  compressedSize: number;
}

export type SyncTone = 'local' | 'syncing' | 'online' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'info' | 'error';
}

export interface CategoryStyle {
  iconKey: 'bullhorn' | 'clipboard' | 'warning' | 'utensils' | 'file';
  accentHex: string;
  iconColorClass: string;
  softBgClass: string;
  textClass: string;
  borderClass: string;
}
