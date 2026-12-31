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

function satupdatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  getOrCreateFolder_();
  return 'Setup database Dokumentasi Sampur selesai.';
}

function getOrCreateFolder_() {
  const existing = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (existing.hasNext()) {
    return existing.next();
  }
  return DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    satupdatabase();
    sheet = ss.getSheetByName(SHEET_NAME);
  }
  return sheet;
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

  const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, safeName + '.' + ext);
  const folder = getOrCreateFolder_();
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200';
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'list';
    if (action !== 'list') {
      return jsonResponse_({ status: 'error', message: 'Action tidak dikenal: ' + action });
    }

    const sheet = getSheet_();
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      return jsonResponse_({ status: 'success', data: [] });
    }

    const rows = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      if (!row[0]) continue;
      rows.push({
        id: String(row[0] || ''),
        category: String(row[1] || ''),
        title: String(row[2] || ''),
        date: row[3] instanceof Date ? Utilities.formatDate(row[3], Session.getScriptTimeZone(), 'yyyy-MM') : String(row[3] || ''),
        location: String(row[4] || ''),
        reporter: String(row[5] || ''),
        status: String(row[6] || 'Selesai'),
        description: String(row[7] || ''),
        photo: String(row[8] || ''),
      });
    }

    return jsonResponse_({ status: 'success', data: rows.reverse() });
  } catch (err) {
    return jsonResponse_({ status: 'error', message: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action;
    const sheet = getSheet_();

    if (action === 'add') {
      const d = body.data || {};
      const id = String(d.id || 'doc-' + new Date().getTime());
      const photoUrl = savePhotoToDrive_(d.photo, id);

      sheet.appendRow([
        id,
        String(d.category || ''),
        String(d.title || ''),
        String(d.date || ''),
        String(d.location || ''),
        String(d.reporter || ''),
        String(d.status || 'Tersimpan'),
        String(d.description || ''),
        photoUrl,
      ]);

      return jsonResponse_({ status: 'success', id: id, photo: photoUrl });
    }

    if (action === 'move') {
      const targetId = String(body.id || '');
      const newCategory = String(body.newCategory || '');
      const values = sheet.getDataRange().getValues();
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][0]) === targetId) {
          sheet.getRange(i + 1, 2).setValue(newCategory);
          return jsonResponse_({ status: 'success' });
        }
      }
      return jsonResponse_({ status: 'error', message: 'Data tidak ditemukan.' });
    }

    if (action === 'delete') {
      const targetId = String(body.id || '');
      const values = sheet.getDataRange().getValues();
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][0]) === targetId) {
          sheet.deleteRow(i + 1);
          return jsonResponse_({ status: 'success' });
        }
      }
      return jsonResponse_({ status: 'error', message: 'Data tidak ditemukan.' });
    }

    return jsonResponse_({ status: 'error', message: 'Action tidak didukung: ' + action });
  } catch (err) {
    return jsonResponse_({ status: 'error', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}
