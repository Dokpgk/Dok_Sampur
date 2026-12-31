import type { DocumentItem, GridColumns } from '../types';
import { hasDisplayablePhoto, sanitizeFileName } from './utils';

export interface PdfPagePlan {
  pageNumber: number;
  totalPages: number;
  cols: GridColumns;
  rows: number;
  gapMm: number;
  items: DocumentItem[];
}

export function buildPdfPages(docs: DocumentItem[], cols: GridColumns): PdfPagePlan[] {
  const validDocs = docs.filter((doc) => hasDisplayablePhoto(doc));
  if (validDocs.length === 0) return [];
  const rowsPerPageMap: Record<GridColumns, number> = { 2: 3, 3: 4, 4: 5 };
  const rowsPerPage = rowsPerPageMap[cols] ?? 4;
  const maxPerPage = cols * rowsPerPage;
  const rawTotalPages = Math.ceil(validDocs.length / maxPerPage);
  const perPage = Math.ceil(validDocs.length / rawTotalPages);

  const nonEmptySlices: DocumentItem[][] = [];
  for (let p = 0; p < rawTotalPages; p++) {
    const items = validDocs.slice(p * perPage, (p + 1) * perPage);
    if (items.length > 0) {
      nonEmptySlices.push(items);
    }
  }

  const totalPages = nonEmptySlices.length;
  return nonEmptySlices.map((items, idx) => {
    const rows = Math.max(1, Math.ceil(items.length / cols));
    const gapMm = rows <= 2 ? 4 : rows <= 3 ? 3 : 2.2;
    return {
      pageNumber: idx + 1,
      totalPages,
      cols,
      rows,
      gapMm,
      items,
    };
  });
}

interface LoadedCanvasImage {
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Loads an image cleanly into a JPEG data URL for jsPDF without canvas tainting errors.
 * Returns null if the remote image server blocks CORS reading.
 */
function loadImageForPdf(src: string): Promise<LoadedCanvasImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!width || !height) {
        resolve(null);
        return;
      }

      try {
        const maxSide = 1400;
        const scale = Math.max(width, height) > maxSide ? maxSide / Math.max(width, height) : 1;
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const jpegUrl = canvas.toDataURL('image/jpeg', 0.9);
        resolve({ dataUrl: jpegUrl, width: targetW, height: targetH });
      } catch {
        // Canvas tainted due to CORS headers
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface ExportPdfResult {
  ok: boolean;
  skippedCorsCount: number;
  error?: string;
}

export async function exportPagesToPdf(
  pages: PdfPagePlan[],
  title: string,
  totalPhotoCount: number,
  categoryName: string,
  cols: GridColumns
): Promise<ExportPdfResult> {
  if (pages.length === 0) {
    return { ok: false, skippedCorsCount: 0, error: 'Tidak ada halaman untuk diekspor.' };
  }

  try {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageW = 210;
    const pageH = 297;
    const margin = 9;
    let skippedCorsCount = 0;

    for (let pageIdx = 0; pageIdx < pages.length; pageIdx++) {
      const page = pages[pageIdx];
      if (pageIdx > 0) pdf.addPage('a4', 'portrait');

      // White background
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pageW, pageH, 'F');

      // Header
      const headerHeight = pageIdx === 0 ? 15 : 11;
      pdf.setTextColor(15, 23, 42);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(pageIdx === 0 ? 13 : 10);
      pdf.text(title, margin, margin + (pageIdx === 0 ? 5 : 4.5), {
        maxWidth: pageW - margin * 2 - 34,
      });

      if (pageIdx === 0) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8.5);
        pdf.setTextColor(100, 116, 139);
        pdf.text(
          `Total: ${totalPhotoCount} foto · Layout A4: ${cols} Kolom`,
          margin,
          margin + 10
        );
      }

      // Page number top-right
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor(71, 85, 105);
      const pageLabel = `Hal ${page.pageNumber} / ${page.totalPages}`;
      pdf.text(pageLabel, pageW - margin, margin + 4.5, { align: 'right' });

      // Divider rule
      pdf.setDrawColor(203, 213, 225);
      pdf.setLineWidth(pageIdx === 0 ? 0.5 : 0.3);
      pdf.line(margin, margin + headerHeight - 2, pageW - margin, margin + headerHeight - 2);

      // Grid area
      const gridTop = margin + headerHeight + 2;
      const gridW = pageW - margin * 2;
      const gridH = pageH - gridTop - margin;
      const gap = page.gapMm;
      const cellW = (gridW - gap * (page.cols - 1)) / page.cols;
      const cellH = (gridH - gap * (page.rows - 1)) / page.rows;

      const loadedImages = await Promise.all(
        page.items.map((item) => loadImageForPdf(item.photo))
      );

      for (let i = 0; i < page.items.length; i++) {
        const col = i % page.cols;
        const row = Math.floor(i / page.cols);
        const cellX = margin + col * (cellW + gap);
        const cellY = gridTop + row * (cellH + gap);

        // Subtle cell frame
        pdf.setFillColor(248, 250, 252);
        pdf.setDrawColor(226, 232, 240);
        pdf.setLineWidth(0.2);
        pdf.roundedRect(cellX, cellY, cellW, cellH, 1.5, 1.5, 'FD');

        const loaded = loadedImages[i];
        if (!loaded) {
          skippedCorsCount += 1;
          pdf.setTextColor(100, 116, 139);
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(7.5);
          pdf.text('Foto eksternal (gunakan Cetak)', cellX + cellW / 2, cellY + cellH / 2, {
            align: 'center',
            maxWidth: cellW - 4,
          });
          continue;
        }

        // Fit image preserving natural aspect ratio (object-contain)
        const pad = 1.2;
        const maxW = cellW - pad * 2;
        const maxH = cellH - pad * 2;
        const imgRatio = loaded.width / loaded.height;
        const boxRatio = maxW / maxH;

        let drawW = maxW;
        let drawH = maxH;
        if (imgRatio > boxRatio) {
          drawW = maxW;
          drawH = maxW / imgRatio;
        } else {
          drawH = maxH;
          drawW = maxH * imgRatio;
        }

        const drawX = cellX + (cellW - drawW) / 2;
        const drawY = cellY + (cellH - drawH) / 2;
        pdf.addImage(loaded.dataUrl, 'JPEG', drawX, drawY, drawW, drawH, undefined, 'FAST');
      }
    }

    const fileName = `Dokumentasi_Sampur_${sanitizeFileName(categoryName)}_${cols}Kolom.pdf`;
    pdf.save(fileName);
    return { ok: true, skippedCorsCount };
  } catch (err) {
    return {
      ok: false,
      skippedCorsCount: 0,
      error: err instanceof Error ? err.message : 'Gagal membuat file PDF.',
    };
  }
}
