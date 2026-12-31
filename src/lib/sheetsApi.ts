import type { DocumentItem } from '../types';
import {
  getScriptUrlValidationError,
  hasDisplayablePhoto,
  normalizeDocRecord,
  normalizePhotoUrl,
} from './utils';

const REQUEST_TIMEOUT_MS = 20000;

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export interface SheetListResult {
  ok: boolean;
  documents: DocumentItem[];
  error?: string;
}

export async function listDocumentsFromSheet(scriptUrl: string): Promise<SheetListResult> {
  const urlErr = getScriptUrlValidationError(scriptUrl);
  if (!scriptUrl.trim() || urlErr) {
    return {
      ok: false,
      documents: [],
      error: urlErr || 'URL Web App Google Apps Script belum diisi.',
    };
  }

  try {
    const separator = scriptUrl.includes('?') ? '&' : '?';
    const res = await fetchWithTimeout(`${scriptUrl}${separator}action=list&t=${Date.now()}`, {
      method: 'GET',
      redirect: 'follow',
    });

    if (!res.ok) {
      return {
        ok: false,
        documents: [],
        error: `HTTP ${res.status}: Pastikan Web App di-deploy dengan akses Anyone.`,
      };
    }

    const text = await res.text();
    if (text.trimStart().startsWith('<')) {
      return {
        ok: false,
        documents: [],
        error:
          'Akses Web App belum publik (mengarah ke halaman login Google). Deploy ulang dengan "Who has access: Anyone".',
      };
    }

    let json: { status?: string; data?: unknown[]; message?: string } | null = null;
    try {
      json = JSON.parse(text);
    } catch {
      return {
        ok: false,
        documents: [],
        error: 'Server tidak mengembalikan JSON. Pastikan Code.gs terbaru sudah di-deploy.',
      };
    }

    if (!json || json.status !== 'success' || !Array.isArray(json.data)) {
      return {
        ok: false,
        documents: [],
        error: json?.message || 'Format respons doGet tidak valid.',
      };
    }

    const normalized = json.data
      .filter((item) => {
        if (!item || typeof item !== 'object') return false;
        const rec = item as Record<string, unknown>;
        if (rec.isSample === true) return false;
        if (typeof rec.id === 'string' && rec.id.trim().toLowerCase().startsWith('sample-')) {
          return false;
        }
        return true;
      })
      .map((item, idx) => normalizeDocRecord(item, idx))
      .filter((item) => Boolean(item.id) && hasDisplayablePhoto(item));

    return { ok: true, documents: normalized };
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'Koneksi ke Google Sheets melewati batas waktu (timeout).'
        : 'Tidak dapat terhubung ke Google Sheets. Periksa koneksi atau akses Web App.';
    return { ok: false, documents: [], error: message };
  }
}

export interface SheetActionResult {
  ok: boolean;
  photo?: string;
  queuedLocal?: boolean;
  error?: string;
}

async function postSheetAction(
  scriptUrl: string,
  payload: Record<string, unknown>
): Promise<SheetActionResult> {
  const urlErr = getScriptUrlValidationError(scriptUrl);
  if (!scriptUrl.trim() || urlErr) {
    return { ok: false, error: urlErr || 'URL Web App Google Sheets belum diatur.' };
  }

  const body = JSON.stringify(payload);
  if (body.length > 2_500_000) {
    return {
      ok: false,
      error: 'Ukuran data foto terlalu besar (> 2.5 MB) untuk dikirim ke Web App.',
    };
  }

  try {
    const res = await fetchWithTimeout(scriptUrl, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
    });

    const text = await res.text();
    if (text.trimStart().startsWith('<')) {
      return {
        ok: false,
        error: 'Akses Web App belum publik. Pastikan Deploy ulang dengan "Who has access: Anyone".',
      };
    }

    let result: { status?: string; message?: string; photo?: string } | null = null;
    try {
      result = JSON.parse(text);
    } catch {
      return {
        ok: false,
        error: 'Respons server bukan JSON valid.',
      };
    }

    if (result?.status !== 'success') {
      return {
        ok: false,
        error: result?.message || 'Server mengembalikan kesalahan.',
      };
    }

    return {
      ok: true,
      photo: result.photo ? normalizePhotoUrl(String(result.photo)) : undefined,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Failed to fetch')) {
      try {
        await fetch(scriptUrl, {
          method: 'POST',
          mode: 'no-cors',
          redirect: 'follow',
          referrerPolicy: 'no-referrer',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body,
        });
        return { ok: true, queuedLocal: true };
      } catch {
        return {
          ok: false,
          error: 'Gagal mengirim data ke Google Sheets.',
        };
      }
    }
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'AbortError'
          ? 'Permintaan ke Google Sheets timeout.'
          : msg,
    };
  }
}

export function addDocumentToSheet(scriptUrl: string, doc: DocumentItem) {
  return postSheetAction(scriptUrl, { action: 'add', data: doc });
}

export function moveDocumentInSheet(scriptUrl: string, id: string, newCategory: string) {
  return postSheetAction(scriptUrl, { action: 'move', id, newCategory });
}

export function deleteDocumentInSheet(scriptUrl: string, id: string) {
  return postSheetAction(scriptUrl, { action: 'delete', id });
}
