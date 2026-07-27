// Kleiner Node-Server für das Mistral-OCR-nach-Excel-Tool.
//
// Verantwortlich für:
//   1. Ausliefern der statischen Weboberfläche (public/index.html)
//   2. Endpunkt POST /api/ocr:
//        - nimmt eine PDF (als Base64) entgegen,
//        - ruft die Mistral-OCR-API auf,
//        - wandelt das Ergebnis in eine Excel-Datei (.xlsx) um,
//        - liefert die Datei zum Download zurück.
//
// Der Mistral-API-Key bleibt serverseitig (Umgebungsvariable MISTRAL_API_KEY)
// oder wird pro Anfrage aus dem Formular übernommen und NICHT gespeichert.

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as XLSX from 'xlsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3939;
const MISTRAL_OCR_URL = 'https://api.mistral.ai/v1/ocr';
const MISTRAL_MODEL = 'mistral-ocr-latest';
// Base64 bläht eine 50-MB-PDF auf ~67 MB auf – etwas Puffer nach oben.
const MAX_BODY_BYTES = 90 * 1024 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// ---------------------------------------------------------------------------
// Markdown -> Tabellenzeilen
// ---------------------------------------------------------------------------

/** Zerlegt eine Markdown-Tabellenzeile ("| a | b |") in ihre Zellen. */
function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((cell) => cell.replace(/\\\|/g, '|').trim());
}

/** Erkennt die Trennzeile einer Markdown-Tabelle ("| --- | :--: |"). */
function isSeparatorRow(line) {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);
}

/**
 * Findet alle GitHub-artigen Markdown-Tabellen in einem Text und gibt sie als
 * Array von Zeilen-Arrays zurück (jede Tabelle = Array aus Zeilen aus Zellen).
 */
function extractMarkdownTables(markdown) {
  const lines = markdown.split(/\r?\n/);
  const tables = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const next = lines[i + 1];
    const looksLikeHeader = line.includes('|') && next && isSeparatorRow(next);
    if (looksLikeHeader) {
      const rows = [splitTableRow(line)];
      let j = i + 2;
      while (j < lines.length && lines[j].includes('|') && !isSeparatorRow(lines[j])) {
        if (lines[j].trim() === '') break;
        rows.push(splitTableRow(lines[j]));
        j++;
      }
      // Auf gleiche Spaltenanzahl normalisieren.
      const cols = Math.max(...rows.map((r) => r.length));
      const normalized = rows.map((r) => {
        const copy = r.slice();
        while (copy.length < cols) copy.push('');
        return copy;
      });
      tables.push(normalized);
      i = j;
    } else {
      i++;
    }
  }
  return tables;
}

/** Entfernt gängige Markdown-Auszeichnungen für die reine Textausgabe. */
function stripMarkdown(text) {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // Bilder
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // Links -> Linktext
    .replace(/^#{1,6}\s*/gm, '') // Überschriften
    .replace(/(\*\*|__)(.*?)\1/g, '$2') // fett
    .replace(/(\*|_)(.*?)\1/g, '$2') // kursiv
    .replace(/`([^`]*)`/g, '$1') // Inline-Code
    .trim();
}

// ---------------------------------------------------------------------------
// OCR-Ergebnis -> Excel-Arbeitsmappe
// ---------------------------------------------------------------------------

export { extractMarkdownTables, isSeparatorRow, stripMarkdown, buildWorkbook };

function buildWorkbook(ocrResult, sourceName) {
  const pages = Array.isArray(ocrResult.pages) ? ocrResult.pages : [];
  const workbook = XLSX.utils.book_new();
  const usedNames = new Set();

  // Excel-Blattnamen dürfen max. 31 Zeichen haben und müssen eindeutig sein.
  const safeSheetName = (name) => {
    let base = String(name).replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Blatt';
    let candidate = base;
    let n = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      const suffix = ` (${n})`;
      candidate = base.slice(0, 31 - suffix.length) + suffix;
      n++;
    }
    usedNames.add(candidate.toLowerCase());
    return candidate;
  };

  let tableCount = 0;
  const overviewRows = [];

  pages.forEach((page) => {
    const pageNo = (page.index ?? 0) + 1;
    const markdown = page.markdown || '';
    const tables = extractMarkdownTables(markdown);

    tables.forEach((rows) => {
      tableCount++;
      const sheet = XLSX.utils.aoa_to_sheet(rows);
      XLSX.utils.book_append_sheet(workbook, sheet, safeSheetName(`Tabelle ${tableCount} (S.${pageNo})`));
    });

    // Reiner Text der Seite (ohne Tabellenzeilen) für die Übersicht.
    const textLines = markdown
      .split(/\r?\n/)
      .filter((l) => !l.includes('|') && !isSeparatorRow(l))
      .map((l) => stripMarkdown(l))
      .filter((l) => l.length > 0);
    textLines.forEach((line) => overviewRows.push([pageNo, line]));
  });

  // Falls gar keine Tabellen gefunden wurden, wird der Text die Haupttabelle.
  if (tableCount === 0) {
    const rows = [['Seite', 'Inhalt'], ...overviewRows];
    const sheet = XLSX.utils.aoa_to_sheet(rows.length > 1 ? rows : [['Seite', 'Inhalt'], ['', '(kein Text erkannt)']]);
    sheet['!cols'] = [{ wch: 8 }, { wch: 100 }];
    XLSX.utils.book_append_sheet(workbook, sheet, 'Inhalt');
  } else {
    // Zusätzliche Übersicht mit dem gesamten Fließtext.
    const rows = [['Seite', 'Text'], ...overviewRows];
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet['!cols'] = [{ wch: 8 }, { wch: 100 }];
    XLSX.utils.book_append_sheet(workbook, sheet, safeSheetName('Text'));
  }

  // Info-Blatt mit Metadaten voranstellen.
  const infoSheet = XLSX.utils.aoa_to_sheet([
    ['Quelldatei', sourceName],
    ['Erstellt am', new Date().toLocaleString('de-DE')],
    ['Seiten', String(pages.length)],
    ['Erkannte Tabellen', String(tableCount)],
    ['OCR-Modell', ocrResult.model || MISTRAL_MODEL],
  ]);
  infoSheet['!cols'] = [{ wch: 20 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(workbook, infoSheet, 'Info');
  // Info an den Anfang der Blattreihenfolge holen.
  workbook.SheetNames = ['Info', ...workbook.SheetNames.filter((n) => n !== 'Info')];

  return workbook;
}

// ---------------------------------------------------------------------------
// HTTP-Hilfen
// ---------------------------------------------------------------------------

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Datei ist zu groß (max. ~50 MB PDF).'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

async function callMistralOcr({ apiKey, dataBase64, mimeType }) {
  const documentUrl = `data:${mimeType || 'application/pdf'};base64,${dataBase64}`;
  const response = await fetch(MISTRAL_OCR_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MISTRAL_MODEL,
      document: { type: 'document_url', document_url: documentUrl },
      include_image_base64: false,
    }),
  });

  const text = await response.text();
  if (!response.ok) {
    let message = text;
    try {
      const parsed = JSON.parse(text);
      message = parsed.message || parsed.error?.message || text;
    } catch {
      /* Rohtext beibehalten */
    }
    const err = new Error(`Mistral-API-Fehler (${response.status}): ${message}`);
    err.status = response.status;
    throw err;
  }
  return JSON.parse(text);
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------

async function handleOcr(req, res) {
  let payload;
  try {
    const raw = await readRequestBody(req);
    payload = JSON.parse(raw.toString('utf-8'));
  } catch (err) {
    sendJson(res, 400, { error: err.message || 'Ungültige Anfrage.' });
    return;
  }

  const apiKey = (payload.apiKey && payload.apiKey.trim()) || process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    sendJson(res, 400, {
      error:
        'Kein Mistral-API-Key vorhanden. Bitte im Feld eintragen oder die Umgebungsvariable MISTRAL_API_KEY setzen.',
    });
    return;
  }
  if (!payload.dataBase64) {
    sendJson(res, 400, { error: 'Keine PDF-Daten empfangen.' });
    return;
  }

  try {
    const ocrResult = await callMistralOcr({
      apiKey,
      dataBase64: payload.dataBase64,
      mimeType: payload.mimeType,
    });
    const workbook = buildWorkbook(ocrResult, payload.filename || 'Dokument.pdf');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    const outName = (payload.filename || 'dokument.pdf').replace(/\.[^.]+$/, '') + '.xlsx';
    res.writeHead(200, {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(outName)}"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  } catch (err) {
    sendJson(res, err.status || 500, { error: err.message || 'OCR fehlgeschlagen.' });
  }
}

async function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const filePath = path.join(__dirname, 'public', path.normalize(urlPath));
  // Verzeichnis-Ausbrüche verhindern.
  if (!filePath.startsWith(path.join(__dirname, 'public'))) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  try {
    const content = await readFile(filePath);
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Nicht gefunden');
  }
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/ocr') {
    handleOcr(req, res);
    return;
  }
  if (req.method === 'GET' && req.url === '/api/config') {
    // Verrät der Oberfläche nur, ob serverseitig ein Key hinterlegt ist.
    sendJson(res, 200, { hasServerKey: Boolean(process.env.MISTRAL_API_KEY) });
    return;
  }
  if (req.method === 'GET') {
    serveStatic(req, res);
    return;
  }
  res.writeHead(405);
  res.end('Method Not Allowed');
});

// Server nur starten, wenn diese Datei direkt ausgeführt wird (nicht beim Import
// aus Tests). `--test` überspringt den Start ebenfalls.
const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isDirectRun) {
  server.listen(PORT, () => {
    console.log(`\n  Mistral-OCR → Excel läuft auf:  http://localhost:${PORT}\n`);
    if (!process.env.MISTRAL_API_KEY) {
      console.log('  Hinweis: MISTRAL_API_KEY ist nicht gesetzt – der Key kann in der Oberfläche eingegeben werden.\n');
    }
  });
}
