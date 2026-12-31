/**
 * Backend Gratis Google Sheets + Google Drive untuk Aplikasi Dokumentasi Sampur
 *
 * Cara Pasang:
 * 1. Buka Google Spreadsheet baru -> menu Ekstensi -> Apps Script.
 * 2. Hapus isi default Code.gs, tempel seluruh kode ini, lalu Simpan.
 * 3. Pilih fungsi `satupdatabase` di toolbar atas -> klik Jalankan (izinkan akses).
 * 4. Klik Terapkan (Deploy) -> Deployment Baru -> pilih jenis "Aplikasi Web".
 *    - Jalankan sebagai (Execute as): Saya (Me)
 *    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
 * 5. Salin URL Web App (.../exec) lalu tempel di menu "Sheet" pada aplikasi Dokumentasi Sampur.
 */

const SHEET_NAME = 'Dokumentasi';
const DRIVE_FOLDER_NAME = 'Dokumentasi Sampur Fotos';
const HEADERS = [
  'id',
  'category',
  'title',
  'date',
  'location',
  'reporter',
  'status',
  'description',
  'photo',
];

const HEADER_ALIASES = {
  id: ['id', 'kode', 'doc_id'],
  category: ['category', 'kategori', 'jenis'],
  title: ['title', 'judul', 'nama'],
  date: ['date', 'tanggal', 'bulan', 'periode'],
  location: ['location', 'lokasi', 'area'],
  reporter: ['reporter', 'pelapor', 'petugas', 'user'],
  status: ['status', 'keterangan'],
  description: ['description', 'deskripsi', 'catatan', 'detail'],
  photo: ['photo', 'foto', 'gambar', 'image', 'url', 'link'],
};

function setupDatabase() {
  return satupdatabase();
}

function satupdatabase() {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    // Pastikan kolom date/bulan (kolom 4) disimpan sebagai teks agar "2026-12" tidak berubah jadi Date object
    sheet.getRange(1, 4, sheet.getMaxRows(), 1).setNumberFormat('@');
  }
  getOrCreateFolder_();
  return 'Setup database Dokumentasi Sampur selesai.';
}

function getSpreadsheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error(
      'Script harus dibuka dari dalam Google Spreadsheet (Ekstensi -> Apps Script).'
    );
  }
  return ss;
}

function getOrCreateFolder_() {
  const existing = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (existing.hasNext()) {
    return existing.next();
  }
  return DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function getSheet_() {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    satupdatabase();
    sheet = ss.getSheetByName(SHEET_NAME);
  }
  return sheet;
}

function buildColumnMap_(headerRow) {
  const normalizedHeaders = (headerRow || []).map(function (h) {
    return String(h || '')
      .trim()
      .toLowerCase();
  });

  const map = {};
  const fallbackIndex = {
    id: 0,
    category: 1,
    title: 2,
    date: 3,
    location: 4,
    reporter: 5,
    status: 6,
    description: 7,
    photo: 8,
  };

  Object.keys(HEADER_ALIASES).forEach(function (field) {
    const aliases = HEADER_ALIASES[field];
    let found = -1;
    for (let i = 0; i < normalizedHeaders.length; i++) {
      if (aliases.indexOf(normalizedHeaders[i]) !== -1) {
        found = i;
        break;
      }
    }
    map[field] = found !== -1 ? found : fallbackIndex[field];
  });

  return map;
}

function formatDateCell_(val) {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM');
  }
  return String(val).trim();
}

function extractDriveFileId_(url) {
  if (!url || typeof url !== 'string') return '';
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch && fileMatch[1]) return fileMatch[1];
  const queryMatch = url.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/);
  if (queryMatch && queryMatch[1]) return queryMatch[1];
  return '';
}

function trashDrivePhotoSafely_(url) {
  const fileId = extractDriveFileId_(url);
  if (!fileId) return;
  try {
    DriveApp.getFileById(fileId).setTrashed(true);
  } catch (err) {
    // Abaikan jika file sudah terhapus atau bukan milik akun ini
  }
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function savePhotoToDrive_(dataUrl, fileName) {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  if (!dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return '';

  const mimeType = match[1];
  const base64Data = match[2];
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const safeName = String(fileName || 'foto').replace(/[^a-zA-Z0-9_-]/g, '_');

  const blob = Utilities.newBlob(
    Utilities.base64Decode(base64Data),
    mimeType,
    safeName + '.' + ext
  );
  const folder = getOrCreateFolder_();
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200';
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'list';

    if (action === 'ping') {
      return jsonResponse_({
        status: 'success',
        message: 'Backend Dokumentasi Sampur aktif.',
        sheet: SHEET_NAME,
      });
    }

    if (action !== 'list') {
      return jsonResponse_({ status: 'error', message: 'Action tidak dikenal: ' + action });
    }

    const sheet = getSheet_();
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      return jsonResponse_({ status: 'success', data: [] });
    }

    const col = buildColumnMap_(values[0]);
    const rows = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const id = String(row[col.id] || '').trim();
      if (!id) continue;

      rows.push({
        id: id,
        category: String(row[col.category] || '').trim(),
        title: String(row[col.title] || '').trim(),
        date: formatDateCell_(row[col.date]),
        location: String(row[col.location] || '').trim(),
        reporter: String(row[col.reporter] || '').trim(),
        status: String(row[col.status] || 'Selesai').trim(),
        description: String(row[col.description] || '').trim(),
        photo: String(row[col.photo] || '').trim(),
      });
    }

    return jsonResponse_({ status: 'success', data: rows.reverse() });
  } catch (err) {
    return jsonResponse_({ status: 'error', message: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    hasLock = lock.tryLock(15000);
    if (!hasLock) {
      return jsonResponse_({
        status: 'error',
        message: 'Server sedang sibuk memproses permintaan lain. Silakan coba lagi.',
      });
    }

    const rawBody = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(rawBody);
    const action = body.action;
    const sheet = getSheet_();
    const values = sheet.getDataRange().getValues();
    const headerRow = values.length > 0 ? values[0] : HEADERS;
    const col = buildColumnMap_(headerRow);

    if (action === 'add') {
      const d = body.data || {};
      const id = String(d.id || 'doc-' + new Date().getTime()).trim();
      const dateText = formatDateCell_(d.date);

      // Cegah duplikat jika request add yang sama dikirim ulang setelah timeout/no-cors
      let existingRowIndex = -1;
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][col.id] || '').trim() === id) {
          existingRowIndex = i + 1;
          break;
        }
      }

      const photoUrl = savePhotoToDrive_(d.photo, id);
      const safeRow = new Array(Math.max(HEADERS.length, headerRow.length)).fill('');
      safeRow[col.id] = id;
      safeRow[col.category] = String(d.category || '').trim();
      safeRow[col.title] = String(d.title || '').trim();
      safeRow[col.date] = dateText ? "'" + dateText : '';
      safeRow[col.location] = String(d.location || '').trim();
      safeRow[col.reporter] = String(d.reporter || '').trim();
      safeRow[col.status] = String(d.status || 'Tersimpan').trim();
      safeRow[col.description] = String(d.description || '').trim();
      safeRow[col.photo] = photoUrl;

      if (existingRowIndex !== -1) {
        const prevPhoto = String(values[existingRowIndex - 1][col.photo] || '').trim();
        if (!photoUrl && prevPhoto) {
          safeRow[col.photo] = prevPhoto;
        }
        sheet.getRange(existingRowIndex, 1, 1, safeRow.length).setValues([safeRow]);
        return jsonResponse_({
          status: 'success',
          id: id,
          photo: safeRow[col.photo],
          updated: true,
        });
      }

      sheet.appendRow(safeRow);
      return jsonResponse_({ status: 'success', id: id, photo: photoUrl });
    }

    if (action === 'move') {
      const targetId = String(body.id || '').trim();
      const newCategory = String(body.newCategory || '').trim();
      if (!targetId || !newCategory) {
        return jsonResponse_({ status: 'error', message: 'ID dan kategori tujuan wajib diisi.' });
      }
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][col.id] || '').trim() === targetId) {
          sheet.getRange(i + 1, col.category + 1).setValue(newCategory);
          return jsonResponse_({ status: 'success', id: targetId, category: newCategory });
        }
      }
      return jsonResponse_({ status: 'error', message: 'Data tidak ditemukan.' });
    }

    if (action === 'delete') {
      const targetId = String(body.id || '').trim();
      if (!targetId) {
        return jsonResponse_({ status: 'error', message: 'ID wajib diisi.' });
      }
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][col.id] || '').trim() === targetId) {
          const photoUrl = String(values[i][col.photo] || '').trim();
          sheet.deleteRow(i + 1);
          trashDrivePhotoSafely_(photoUrl);
          return jsonResponse_({ status: 'success', id: targetId });
        }
      }
      return jsonResponse_({ status: 'error', message: 'Data tidak ditemukan.' });
    }

    return jsonResponse_({ status: 'error', message: 'Action tidak didukung: ' + action });
  } catch (err) {
    return jsonResponse_({ status: 'error', message: String(err) });
  } finally {
    if (hasLock) {
      lock.releaseLock();
    }
  }
}
