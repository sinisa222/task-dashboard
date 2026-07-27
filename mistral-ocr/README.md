# Mistral OCR → Excel

Ein kleines Browser-Tool, das PDF-Dateien mit **Mistral OCR** einliest und in
eine **Excel-Tabelle (.xlsx)** umwandelt.

- Erkannte Tabellen landen jeweils auf einem eigenen Excel-Blatt, der übrige
  Text kommt zusätzlich auf ein Übersichtsblatt, plus ein `Info`-Blatt mit
  Metadaten.
- Excel-Erzeugung via [SheetJS](https://sheetjs.com).

Es gibt zwei Varianten – wähle eine:

| Variante | Datei | Braucht | Für wen |
| --- | --- | --- | --- |
| **A – Einzelne HTML-Datei** | `mistral-ocr-excel.html` | nur einen Browser | einfach herunterladen & doppelklicken |
| **B – Lokaler Server** | `server.mjs` | Node.js | wenn der Browser den direkten API-Aufruf per CORS blockiert |

---

## Variante A: Einzelne HTML-Datei (empfohlen für „einfach lokal öffnen")

Die Datei **`mistral-ocr-excel.html`** ist vollständig eigenständig – die
Excel-Bibliothek ist eingebettet. Herunterladen, doppelklicken, im Browser
öffnen. Internet wird nur für den Mistral-OCR-Aufruf gebraucht.

1. Datei öffnen.
2. Mistral API-Key eintragen (optional im Browser merkbar).
3. PDF per Drag & Drop wählen und auf **„In Excel umwandeln"** klicken.
4. Die `.xlsx` wird heruntergeladen.

> Der API-Key und die PDF gehen ausschließlich an `api.mistral.ai` – es gibt
> keinen Zwischenserver. Falls dein Browser die direkte Anfrage aus einer
> lokalen Datei blockiert (CORS), nimm Variante B.

Die HTML-Datei wird aus `build-standalone.mjs` erzeugt und kann bei Bedarf neu
gebaut werden:

```bash
cd mistral-ocr
npm install          # holt SheetJS
node build-standalone.mjs
```

---

## Variante B: Lokaler Server

- Läuft komplett lokal über einen schlanken Node-Server.
- Der Mistral-API-Key kann serverseitig hinterlegt werden bzw. wird nur pro
  Anfrage verwendet und **nicht gespeichert**.

### Voraussetzungen (Variante B)

- Node.js 18 oder neuer (nutzt das eingebaute `fetch`)
- Ein Mistral-API-Key: https://console.mistral.ai

### Installation & Start

```bash
cd mistral-ocr
npm install
npm start
```

Danach im Browser öffnen: **http://localhost:3939**

Den API-Key entweder direkt in der Oberfläche eingeben oder vorab als
Umgebungsvariable setzen:

```bash
export MISTRAL_API_KEY="dein-key"
npm start
```

Optional lässt sich der Port über `PORT` ändern (`PORT=8080 npm start`).

### Bedienung

1. PDF per Drag & Drop oder Klick auswählen.
2. Auf **„In Excel umwandeln"** klicken.
3. Die fertige `.xlsx`-Datei wird automatisch heruntergeladen.

## Wie die Umwandlung funktioniert

Mistral OCR liefert pro Seite Markdown zurück. Der Server:

1. erkennt GitHub-artige Markdown-Tabellen und legt jede als eigenes
   Excel-Blatt an (`Tabelle 1 (S.1)`, …),
2. sammelt den restlichen Fließtext auf einem `Text`- bzw. `Inhalt`-Blatt,
3. stellt ein `Info`-Blatt mit Metadaten (Quelldatei, Seitenzahl, Modell) voran.

## Hinweis zu Sicherheit

Die Abhängigkeit `xlsx` (SheetJS 0.18.5) wird hier ausschließlich zum
*Schreiben* von Dateien genutzt; die für ältere Versionen gemeldeten Lücken
betreffen das *Parsen* fremder Tabellen und werden hier nicht ausgelöst.
