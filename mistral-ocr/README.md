# Mistral OCR → Excel

Ein kleines Browser-Tool, das PDF-Dateien mit **Mistral OCR** einliest und in
eine **Excel-Tabelle (.xlsx)** umwandelt.

- Läuft komplett lokal über einen schlanken Node-Server (keine externen
  Frameworks außer [SheetJS](https://sheetjs.com) zum Schreiben der Excel-Datei).
- Der Mistral-API-Key bleibt auf dem Server bzw. wird nur pro Anfrage verwendet
  und **nicht gespeichert**.
- Erkannte Tabellen landen jeweils auf einem eigenen Excel-Blatt, der übrige
  Text kommt zusätzlich auf ein Übersichtsblatt.

## Voraussetzungen

- Node.js 18 oder neuer (nutzt das eingebaute `fetch`)
- Ein Mistral-API-Key: https://console.mistral.ai

## Installation & Start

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

## Bedienung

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
