// Baut eine einzelne, eigenständige HTML-Datei (mistral-ocr-excel.html),
// die lokal im Browser geöffnet werden kann. Die SheetJS-Bibliothek wird
// direkt eingebettet, sodass keine Internetverbindung für die Excel-Erzeugung
// nötig ist (nur der Mistral-OCR-Aufruf braucht Netz).

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sheetjs = readFileSync(path.join(__dirname, 'node_modules/xlsx/dist/xlsx.mini.min.js'), 'utf-8');

const html = `<!DOCTYPE html>
<html lang="de">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mistral OCR → Excel (lokal)</title>
    <style>
      :root {
        --bg: #0f172a; --card: #1e293b; --card-2: #273449; --accent: #fb923c;
        --accent-2: #f97316; --text: #e2e8f0; --muted: #94a3b8; --border: #334155;
        --ok: #34d399; --err: #f87171;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        background: linear-gradient(160deg, #0f172a, #111c33); color: var(--text);
        min-height: 100vh; display: flex; align-items: flex-start; justify-content: center;
        padding: 40px 16px;
      }
      .app { width: 100%; max-width: 620px; }
      header { text-align: center; margin-bottom: 28px; }
      header h1 { font-size: 1.6rem; margin: 0 0 6px; }
      header p { color: var(--muted); margin: 0; font-size: 0.95rem; }
      .card {
        background: var(--card); border: 1px solid var(--border); border-radius: 16px;
        padding: 22px; margin-bottom: 18px;
      }
      label { display: block; font-size: 0.85rem; color: var(--muted); margin-bottom: 6px; }
      .row { display: flex; gap: 10px; align-items: center; }
      input[type="password"], input[type="text"] {
        width: 100%; padding: 11px 12px; border-radius: 10px; border: 1px solid var(--border);
        background: var(--card-2); color: var(--text); font-size: 0.95rem;
      }
      input:focus { outline: 2px solid var(--accent); outline-offset: 0; }
      .toggle {
        background: var(--card-2); border: 1px solid var(--border); color: var(--muted);
        border-radius: 10px; padding: 0 12px; height: 42px; cursor: pointer; white-space: nowrap;
      }
      .checkbox { display: flex; align-items: center; gap: 8px; margin-top: 12px; color: var(--muted); font-size: 0.85rem; }
      .hint { font-size: 0.78rem; color: var(--muted); margin-top: 6px; }
      .dropzone {
        border: 2px dashed var(--border); border-radius: 14px; padding: 34px 18px;
        text-align: center; cursor: pointer; transition: border-color .15s, background .15s;
        background: var(--card-2);
      }
      .dropzone.drag { border-color: var(--accent); background: #2d3a52; }
      .dropzone svg { width: 42px; height: 42px; color: var(--accent); margin-bottom: 10px; }
      .dropzone strong { color: var(--text); }
      .filename { margin-top: 14px; font-size: 0.9rem; color: var(--text); }
      button.primary {
        width: 100%; margin-top: 16px; padding: 13px; border: none; border-radius: 12px;
        background: linear-gradient(135deg, var(--accent), var(--accent-2)); color: #1a1005;
        font-weight: 700; font-size: 1rem; cursor: pointer;
      }
      button.primary:disabled { opacity: .5; cursor: not-allowed; }
      .status {
        margin-top: 16px; padding: 12px 14px; border-radius: 10px; font-size: 0.9rem;
        display: none; white-space: pre-wrap;
      }
      .status.show { display: block; }
      .status.info { background: #1c2c46; color: var(--text); border: 1px solid var(--border); }
      .status.ok { background: #0c3b2e; color: var(--ok); border: 1px solid #14805f; }
      .status.err { background: #3b1414; color: var(--err); border: 1px solid #7f1d1d; }
      .spinner {
        display: inline-block; width: 14px; height: 14px; margin-right: 8px;
        border: 2px solid rgba(255,255,255,.3); border-top-color: #fff; border-radius: 50%;
        animation: spin .8s linear infinite; vertical-align: -2px;
      }
      @keyframes spin { to { transform: rotate(360deg); } }
      footer { text-align: center; color: var(--muted); font-size: 0.78rem; margin-top: 8px; line-height: 1.5; }
      a { color: var(--accent); }
    </style>
  </head>
  <body>
    <div class="app">
      <header>
        <h1>📄 → 📊 Mistral OCR → Excel</h1>
        <p>PDF lokal auswählen, per Mistral OCR auslesen und als Excel-Tabelle speichern.</p>
      </header>

      <div class="card">
        <label for="apiKey">Mistral API-Key</label>
        <div class="row">
          <input type="password" id="apiKey" placeholder="Dein Mistral API-Key" autocomplete="off" />
          <button type="button" class="toggle" id="toggleKey">anzeigen</button>
        </div>
        <label class="checkbox"><input type="checkbox" id="remember" /> Key in diesem Browser merken (localStorage)</label>
        <div class="hint">Der Key wird direkt vom Browser an die Mistral-API gesendet. Ohne Häkchen wird er nicht gespeichert.</div>
      </div>

      <div class="card">
        <label>PDF-Datei</label>
        <div class="dropzone" id="dropzone">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M12 16V4m0 0L8 8m4-4l4 4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <div><strong>Datei hierher ziehen</strong> oder klicken zum Auswählen</div>
          <div class="hint">PDF, max. 50 MB / 1000 Seiten</div>
          <div class="filename" id="filename"></div>
        </div>
        <input type="file" id="fileInput" accept="application/pdf,.pdf" hidden />

        <button class="primary" id="convertBtn" disabled>In Excel umwandeln</button>
        <div class="status" id="status"></div>
      </div>

      <footer>
        Läuft komplett lokal – nichts wird an einen eigenen Server gesendet.<br />
        Der API-Key und die PDF gehen nur an <code>api.mistral.ai</code>.
      </footer>
    </div>

    <!-- Eingebettete SheetJS-Bibliothek (xlsx.mini) zum Schreiben der Excel-Datei -->
    <script>${sheetjs}</script>

    <script>
      const $ = (id) => document.getElementById(id);
      const dropzone = $('dropzone');
      const fileInput = $('fileInput');
      const filenameEl = $('filename');
      const convertBtn = $('convertBtn');
      const statusEl = $('status');
      const apiKeyEl = $('apiKey');
      const rememberEl = $('remember');

      const MISTRAL_OCR_URL = 'https://api.mistral.ai/v1/ocr';
      const MISTRAL_MODEL = 'mistral-ocr-latest';
      let selectedFile = null;

      // Gemerkten Key laden.
      try {
        const saved = localStorage.getItem('mistralApiKey');
        if (saved) { apiKeyEl.value = saved; rememberEl.checked = true; }
      } catch (e) {}

      $('toggleKey').addEventListener('click', () => {
        const show = apiKeyEl.type === 'password';
        apiKeyEl.type = show ? 'text' : 'password';
        $('toggleKey').textContent = show ? 'verbergen' : 'anzeigen';
      });

      // ---- Markdown -> Tabellenzeilen -------------------------------------
      function splitTableRow(line) {
        let t = line.trim();
        if (t.startsWith('|')) t = t.slice(1);
        if (t.endsWith('|')) t = t.slice(0, -1);
        return t.split('|').map((c) => c.replace(/\\\\\\|/g, '|').trim());
      }
      function isSeparatorRow(line) {
        return /^\\s*\\|?\\s*:?-{2,}:?\\s*(\\|\\s*:?-{2,}:?\\s*)*\\|?\\s*$/.test(line);
      }
      function extractMarkdownTables(markdown) {
        const lines = markdown.split(/\\r?\\n/);
        const tables = [];
        let i = 0;
        while (i < lines.length) {
          const line = lines[i], next = lines[i + 1];
          if (line.includes('|') && next && isSeparatorRow(next)) {
            const rows = [splitTableRow(line)];
            let j = i + 2;
            while (j < lines.length && lines[j].includes('|') && !isSeparatorRow(lines[j])) {
              if (lines[j].trim() === '') break;
              rows.push(splitTableRow(lines[j])); j++;
            }
            const cols = Math.max.apply(null, rows.map((r) => r.length));
            tables.push(rows.map((r) => { const c = r.slice(); while (c.length < cols) c.push(''); return c; }));
            i = j;
          } else { i++; }
        }
        return tables;
      }
      function stripMarkdown(text) {
        return text
          .replace(/!\\[[^\\]]*\\]\\([^)]*\\)/g, '')
          .replace(/\\[([^\\]]*)\\]\\([^)]*\\)/g, '$1')
          .replace(/^#{1,6}\\s*/gm, '')
          .replace(/(\\*\\*|__)(.*?)\\1/g, '$2')
          .replace(/(\\*|_)(.*?)\\1/g, '$2')
          .replace(/\`([^\`]*)\`/g, '$1')
          .trim();
      }

      // ---- OCR-Ergebnis -> Excel-Arbeitsmappe -----------------------------
      function buildWorkbook(ocrResult, sourceName) {
        const pages = Array.isArray(ocrResult.pages) ? ocrResult.pages : [];
        const wb = XLSX.utils.book_new();
        const used = new Set();
        const safe = (name) => {
          let base = String(name).replace(/[\\\\/?*[\\]:]/g, ' ').trim().slice(0, 31) || 'Blatt';
          let cand = base, n = 2;
          while (used.has(cand.toLowerCase())) { const s = ' (' + n + ')'; cand = base.slice(0, 31 - s.length) + s; n++; }
          used.add(cand.toLowerCase()); return cand;
        };

        let tableCount = 0;
        const overview = [];
        pages.forEach((page) => {
          const pageNo = (page.index == null ? 0 : page.index) + 1;
          const md = page.markdown || '';
          extractMarkdownTables(md).forEach((rows) => {
            tableCount++;
            XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), safe('Tabelle ' + tableCount + ' (S.' + pageNo + ')'));
          });
          md.split(/\\r?\\n/)
            .filter((l) => !l.includes('|') && !isSeparatorRow(l))
            .map(stripMarkdown).filter((l) => l.length > 0)
            .forEach((l) => overview.push([pageNo, l]));
        });

        if (tableCount === 0) {
          const rows = [['Seite', 'Inhalt']].concat(overview.length ? overview : [['', '(kein Text erkannt)']]);
          const s = XLSX.utils.aoa_to_sheet(rows); s['!cols'] = [{ wch: 8 }, { wch: 100 }];
          XLSX.utils.book_append_sheet(wb, s, 'Inhalt');
        } else {
          const s = XLSX.utils.aoa_to_sheet([['Seite', 'Text']].concat(overview)); s['!cols'] = [{ wch: 8 }, { wch: 100 }];
          XLSX.utils.book_append_sheet(wb, s, safe('Text'));
        }

        const info = XLSX.utils.aoa_to_sheet([
          ['Quelldatei', sourceName],
          ['Erstellt am', new Date().toLocaleString('de-DE')],
          ['Seiten', String(pages.length)],
          ['Erkannte Tabellen', String(tableCount)],
          ['OCR-Modell', ocrResult.model || MISTRAL_MODEL],
        ]);
        info['!cols'] = [{ wch: 20 }, { wch: 60 }];
        XLSX.utils.book_append_sheet(wb, info, 'Info');
        wb.SheetNames = ['Info'].concat(wb.SheetNames.filter((n) => n !== 'Info'));
        return wb;
      }

      // ---- UI -------------------------------------------------------------
      function setStatus(type, message, busy) {
        statusEl.className = 'status show ' + type;
        statusEl.innerHTML = (busy ? '<span class="spinner"></span>' : '') + message;
      }
      function clearStatus() { statusEl.className = 'status'; statusEl.textContent = ''; }

      function selectFile(file) {
        if (!file) return;
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
          setStatus('err', 'Bitte eine PDF-Datei auswählen.'); return;
        }
        selectedFile = file;
        filenameEl.textContent = '✓ ' + file.name + ' (' + (file.size / 1024 / 1024).toFixed(2) + ' MB)';
        convertBtn.disabled = false; clearStatus();
      }

      dropzone.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => selectFile(e.target.files[0]));
      ['dragenter', 'dragover'].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add('drag'); }));
      ['dragleave', 'drop'].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove('drag'); }));
      dropzone.addEventListener('drop', (e) => { if (e.dataTransfer.files && e.dataTransfer.files[0]) selectFile(e.dataTransfer.files[0]); });

      function fileToBase64(file) {
        return new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result).split(',')[1]);
          r.onerror = reject;
          r.readAsDataURL(file);
        });
      }

      convertBtn.addEventListener('click', async () => {
        if (!selectedFile) return;
        const apiKey = apiKeyEl.value.trim();
        if (!apiKey) { setStatus('err', 'Bitte zuerst den Mistral API-Key eingeben.'); return; }

        try { localStorage.setItem('mistralApiKey', rememberEl.checked ? apiKey : ''); if (!rememberEl.checked) localStorage.removeItem('mistralApiKey'); } catch (e) {}

        convertBtn.disabled = true;
        setStatus('info', 'Datei wird gelesen …', true);
        try {
          const dataBase64 = await fileToBase64(selectedFile);
          const documentUrl = 'data:' + (selectedFile.type || 'application/pdf') + ';base64,' + dataBase64;
          setStatus('info', 'OCR läuft bei Mistral … das kann je nach Seitenzahl etwas dauern.', true);

          let resp;
          try {
            resp = await fetch(MISTRAL_OCR_URL, {
              method: 'POST',
              headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                model: MISTRAL_MODEL,
                document: { type: 'document_url', document_url: documentUrl },
                include_image_base64: false,
              }),
            });
          } catch (netErr) {
            throw new Error('Netzwerk-/CORS-Fehler beim Aufruf der Mistral-API. Prüfe deine Internetverbindung. Falls der Browser die Anfrage blockiert, nutze die Server-Variante aus dem Projekt (Ordner mistral-ocr/).');
          }

          const text = await resp.text();
          if (!resp.ok) {
            let msg = text;
            try { const p = JSON.parse(text); msg = p.message || (p.error && p.error.message) || text; } catch (e) {}
            throw new Error('Mistral-API-Fehler (' + resp.status + '): ' + msg);
          }
          const ocrResult = JSON.parse(text);

          setStatus('info', 'Excel-Datei wird erstellt …', true);
          const wb = buildWorkbook(ocrResult, selectedFile.name);
          const outName = selectedFile.name.replace(/\\.[^.]+$/, '') + '.xlsx';
          XLSX.writeFile(wb, outName, { bookType: 'xlsx' });

          setStatus('ok', '✓ Fertig! Die Excel-Datei „' + outName + '" wurde heruntergeladen.');
        } catch (err) {
          setStatus('err', '✗ ' + err.message);
        } finally {
          convertBtn.disabled = false;
        }
      });
    </script>
  </body>
</html>
`;

const out = path.join(__dirname, 'mistral-ocr-excel.html');
writeFileSync(out, html, 'utf-8');
console.log('Erstellt:', out, '(' + (html.length / 1024).toFixed(0) + ' KB)');
