import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import {
  DocumentArrowUpIcon,
  ArrowDownTrayIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
  CursorArrowRaysIcon,
  PencilIcon,
  TrashIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';
import SignaturePad from './SignaturePad';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).href;

const TOOLS = { SELECT: 'select', TEXT: 'text', CHECKBOX: 'checkbox', SIGNATURE: 'signature' };

const TOOL_DEFS = [
  { id: TOOLS.SELECT, label: 'Auswählen', icon: CursorArrowRaysIcon, shortcut: 'S' },
  { id: TOOLS.TEXT, label: 'Textfeld', icon: PencilIcon, shortcut: 'T' },
  {
    id: TOOLS.CHECKBOX,
    label: 'Kontrollkästchen',
    icon: CheckIcon,
    shortcut: 'C',
  },
  {
    id: TOOLS.SIGNATURE,
    label: 'Unterschrift',
    icon: ({ className }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 17c3-3 6 0 9-3s6-6 9-3" />
        <line x1="3" y1="20" x2="21" y2="20" />
      </svg>
    ),
    shortcut: 'G',
  },
];

let annIdCounter = 1;
const nextId = () => String(annIdCounter++);

function PdfFiller() {
  const [pdfBytesRaw, setPdfBytesRaw] = useState(null);
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.4);
  const [tool, setTool] = useState(TOOLS.SELECT);
  const [annotations, setAnnotations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [pendingSigPos, setPendingSigPos] = useState(null);
  const [fileName, setFileName] = useState('');
  const [canvasSize, setCanvasSize] = useState({ w: 0, h: 0 });

  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const fileInputRef = useRef(null);
  const renderTaskRef = useRef(null);
  const dragState = useRef(null);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 's' || e.key === 'S') setTool(TOOLS.SELECT);
      if (e.key === 't' || e.key === 'T') setTool(TOOLS.TEXT);
      if (e.key === 'c' || e.key === 'C') setTool(TOOLS.CHECKBOX);
      if (e.key === 'g' || e.key === 'G') setTool(TOOLS.SIGNATURE);
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !editingId) {
        setAnnotations(prev => prev.filter(a => a.id !== selectedId));
        setSelectedId(null);
      }
      if (e.key === 'Escape') { setSelectedId(null); setEditingId(null); setTool(TOOLS.SELECT); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, editingId]);

  // Load PDF file
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const arrayBuf = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);
    setPdfBytesRaw(bytes);
    const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
    setPdfJsDoc(doc);
    setPageCount(doc.numPages);
    setCurrentPage(1);
    setAnnotations([]);
    setSelectedId(null);
    setEditingId(null);
  };

  // Render current page
  useEffect(() => {
    if (!pdfJsDoc) return;
    let cancelled = false;

    const render = async () => {
      if (renderTaskRef.current) {
        try { renderTaskRef.current.cancel(); } catch {}
      }
      const page = await pdfJsDoc.getPage(currentPage);
      const vp = page.getViewport({ scale });
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      canvas.width = vp.width;
      canvas.height = vp.height;
      setCanvasSize({ w: vp.width, h: vp.height });
      const ctx = canvas.getContext('2d');
      const task = page.render({ canvasContext: ctx, viewport: vp });
      renderTaskRef.current = task;
      try { await task.promise; } catch {}
    };

    render();
    return () => { cancelled = true; };
  }, [pdfJsDoc, currentPage, scale]);

  // Place annotation on overlay click
  const handleOverlayClick = (e) => {
    if (dragState.current?.moved) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (tool === TOOLS.TEXT) {
      const id = nextId();
      setAnnotations(prev => [...prev, { id, type: 'text', pageNum: currentPage, x, y, w: 160, h: 28, value: '', fontSize: 13 }]);
      setEditingId(id);
      setSelectedId(id);
      setTool(TOOLS.SELECT);
    } else if (tool === TOOLS.CHECKBOX) {
      setAnnotations(prev => [...prev, { id: nextId(), type: 'checkbox', pageNum: currentPage, x, y, size: 20, checked: false }]);
      setTool(TOOLS.SELECT);
    } else if (tool === TOOLS.SIGNATURE) {
      setPendingSigPos({ x, y });
      setShowSignaturePad(true);
    } else {
      setSelectedId(null);
      setEditingId(null);
    }
  };

  // Drag annotation
  const startDrag = (e, id) => {
    e.stopPropagation();
    if (tool !== TOOLS.SELECT) return;
    setSelectedId(id);
    setEditingId(null);

    const ann = annotations.find(a => a.id === id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = ann.x;
    const origY = ann.y;
    dragState.current = { moved: false };

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragState.current.moved = true;
      setAnnotations(prev => prev.map(a => a.id === id ? { ...a, x: origX + dx, y: origY + dy } : a));
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      setTimeout(() => { dragState.current = null; }, 50);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const deleteAnnotation = (e, id) => {
    e.stopPropagation();
    setAnnotations(prev => prev.filter(a => a.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const toggleCheckbox = (e, id) => {
    e.stopPropagation();
    setAnnotations(prev => prev.map(a => a.id === id ? { ...a, checked: !a.checked } : a));
  };

  const handleSignatureSave = (imageData) => {
    if (pendingSigPos) {
      setAnnotations(prev => [...prev, {
        id: nextId(), type: 'signature', pageNum: currentPage,
        x: pendingSigPos.x, y: pendingSigPos.y, w: 200, h: 80, imageData,
      }]);
    }
    setShowSignaturePad(false);
    setPendingSigPos(null);
    setTool(TOOLS.SELECT);
  };

  // Export PDF with embedded annotations
  const exportPdf = async () => {
    if (!pdfBytesRaw || !pdfJsDoc) return;
    const pdfLibDoc = await PDFDocument.load(pdfBytesRaw);
    const helvetica = await pdfLibDoc.embedFont(StandardFonts.Helvetica);
    const libPages = pdfLibDoc.getPages();

    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const annsOnPage = annotations.filter(a => a.pageNum === pageNum);
      if (!annsOnPage.length) continue;

      const jsPage = await pdfJsDoc.getPage(pageNum);
      const vp = jsPage.getViewport({ scale });
      const libPage = libPages[pageNum - 1];
      const { width: pdfW, height: pdfH } = libPage.getSize();

      const toX = (sx) => (sx / vp.width) * pdfW;
      const toY = (sy) => pdfH - (sy / vp.height) * pdfH;

      for (const ann of annsOnPage) {
        if (ann.type === 'text' && ann.value.trim()) {
          const fs = ann.fontSize * (pdfW / vp.width);
          libPage.drawText(ann.value, {
            x: toX(ann.x) + 2,
            y: toY(ann.y + ann.h) + 4,
            size: Math.max(6, fs),
            font: helvetica,
            color: rgb(0, 0, 0),
          });
        } else if (ann.type === 'checkbox') {
          const sz = ann.size * (pdfW / vp.width);
          const bx = toX(ann.x);
          const by = toY(ann.y + ann.size);
          libPage.drawRectangle({ x: bx, y: by, width: sz, height: sz, borderColor: rgb(0, 0, 0), borderWidth: 1 });
          if (ann.checked) {
            libPage.drawText('✓', { x: bx + 1, y: by + 1, size: sz * 0.85, font: helvetica, color: rgb(0, 0.45, 0) });
          }
        } else if (ann.type === 'signature' && ann.imageData) {
          try {
            const base64 = ann.imageData.split(',')[1];
            const imgBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
            const img = await pdfLibDoc.embedPng(imgBytes);
            const sigW = (ann.w / vp.width) * pdfW;
            const sigH = (ann.h / vp.height) * pdfH;
            libPage.drawImage(img, { x: toX(ann.x), y: toY(ann.y + ann.h), width: sigW, height: sigH });
          } catch {}
        }
      }
    }

    const outBytes = await pdfLibDoc.save();
    const blob = new Blob([outBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName ? `ausgefuellt_${fileName}` : 'ausgefuellt.pdf';
    a.click();
    URL.revokeObjectURL(url);
  };

  const pageAnns = annotations.filter(a => a.pageNum === currentPage);
  const cursorClass = {
    [TOOLS.SELECT]: 'cursor-default',
    [TOOLS.TEXT]: 'cursor-text',
    [TOOLS.CHECKBOX]: 'cursor-cell',
    [TOOLS.SIGNATURE]: 'cursor-crosshair',
  }[tool];

  return (
    <div className="flex flex-col h-full" data-testid="pdf-filler">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl shadow-soft p-4 mb-4 flex flex-wrap items-center gap-3">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-sm font-medium transition-colors"
        >
          <DocumentArrowUpIcon className="h-4 w-4" />
          PDF öffnen
        </button>
        <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden" onChange={handleFileChange} />

        {fileName && <span className="text-sm text-neutral-500 truncate max-w-[200px]">{fileName}</span>}

        {pdfJsDoc && (
          <>
            <div className="h-6 w-px bg-neutral-200 mx-1" />

            {/* Tool buttons */}
            {TOOL_DEFS.map(({ id, label, icon: Icon, shortcut }) => (
              <button
                key={id}
                onClick={() => setTool(id)}
                title={`${label} (${shortcut})`}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  tool === id
                    ? 'bg-primary-100 text-primary-700 shadow-inner'
                    : 'text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}

            <div className="h-6 w-px bg-neutral-200 mx-1" />

            {/* Zoom */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setScale(s => Math.max(0.5, s - 0.2))}
                className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-600"
                title="Verkleinern"
              >
                <MagnifyingGlassMinusIcon className="h-4 w-4" />
              </button>
              <span className="text-sm text-neutral-600 min-w-[3rem] text-center">{Math.round(scale * 100)}%</span>
              <button
                onClick={() => setScale(s => Math.min(3, s + 0.2))}
                className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-600"
                title="Vergrößern"
              >
                <MagnifyingGlassPlusIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="h-6 w-px bg-neutral-200 mx-1" />

            {/* Page nav */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-600 disabled:opacity-40"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <span className="text-sm text-neutral-600 whitespace-nowrap">
                Seite {currentPage} / {pageCount}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(pageCount, p + 1))}
                disabled={currentPage >= pageCount}
                className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-600 disabled:opacity-40"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="ml-auto">
              <button
                onClick={exportPdf}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-medium transition-colors"
              >
                <ArrowDownTrayIcon className="h-4 w-4" />
                PDF speichern
              </button>
            </div>
          </>
        )}
      </div>

      {/* PDF canvas area */}
      {!pdfJsDoc ? (
        <div
          className="flex-1 bg-white rounded-2xl shadow-soft flex flex-col items-center justify-center gap-4 cursor-pointer min-h-[400px] border-2 border-dashed border-neutral-200 hover:border-primary-300 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <DocumentArrowUpIcon className="h-16 w-16 text-neutral-300" />
          <p className="text-neutral-500 text-lg font-medium">PDF hier ablegen oder klicken</p>
          <p className="text-neutral-400 text-sm">Felder ausfüllen, Kästchen ankreuzen, Unterschrift einfügen</p>
        </div>
      ) : (
        <div className="bg-neutral-100 rounded-2xl overflow-auto shadow-inner flex-1 flex justify-center p-6">
          <div className="relative inline-block shadow-xl rounded">
            {/* PDF canvas */}
            <canvas ref={canvasRef} className="block rounded" />

            {/* Annotation overlay */}
            <div
              ref={overlayRef}
              className={`absolute inset-0 ${cursorClass}`}
              style={{ width: canvasSize.w, height: canvasSize.h }}
              onClick={handleOverlayClick}
            >
              {pageAnns.map(ann => (
                <AnnotationElement
                  key={ann.id}
                  ann={ann}
                  isSelected={selectedId === ann.id}
                  isEditing={editingId === ann.id}
                  tool={tool}
                  onMouseDown={(e) => startDrag(e, ann.id)}
                  onDelete={(e) => deleteAnnotation(e, ann.id)}
                  onToggle={(e) => toggleCheckbox(e, ann.id)}
                  onStartEdit={(e) => {
                    e.stopPropagation();
                    if (tool === TOOLS.SELECT) { setEditingId(ann.id); setSelectedId(ann.id); }
                  }}
                  onValueChange={(val) => setAnnotations(prev => prev.map(a => a.id === ann.id ? { ...a, value: val } : a))}
                  onBlur={() => setEditingId(null)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Hint bar */}
      {pdfJsDoc && (
        <div className="mt-3 text-center text-xs text-neutral-400">
          {tool === TOOLS.SELECT && 'Klicken & ziehen zum Verschieben · Entf zum Löschen · T/C/G für Werkzeuge'}
          {tool === TOOLS.TEXT && 'Klicken zum Platzieren eines Textfeldes'}
          {tool === TOOLS.CHECKBOX && 'Klicken zum Platzieren eines Kontrollkästchens'}
          {tool === TOOLS.SIGNATURE && 'Klicken zum Platzieren einer Unterschrift'}
        </div>
      )}

      {showSignaturePad && (
        <SignaturePad
          onSave={handleSignatureSave}
          onCancel={() => { setShowSignaturePad(false); setPendingSigPos(null); setTool(TOOLS.SELECT); }}
        />
      )}
    </div>
  );
}

function AnnotationElement({ ann, isSelected, isEditing, tool, onMouseDown, onDelete, onToggle, onStartEdit, onValueChange, onBlur }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (isEditing && inputRef.current) inputRef.current.focus();
  }, [isEditing]);

  const selectionRing = isSelected ? 'ring-2 ring-primary-500 ring-offset-1' : '';

  if (ann.type === 'text') {
    return (
      <div
        className={`absolute group ${selectionRing} rounded`}
        style={{ left: ann.x, top: ann.y, minWidth: ann.w }}
        onMouseDown={onMouseDown}
        onDoubleClick={onStartEdit}
      >
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={ann.value}
            onChange={(e) => onValueChange(e.target.value)}
            onBlur={onBlur}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            style={{ fontSize: ann.fontSize, minWidth: ann.w }}
            className="border border-primary-400 rounded px-1.5 py-0.5 bg-white/90 text-neutral-800 outline-none shadow-sm"
          />
        ) : (
          <div
            style={{ fontSize: ann.fontSize, minWidth: ann.w, minHeight: ann.h }}
            className={`px-1.5 py-0.5 rounded border ${
              ann.value ? 'border-transparent bg-transparent' : 'border-dashed border-primary-300 bg-primary-50/60'
            } text-neutral-800 cursor-move select-none`}
          >
            {ann.value || <span className="text-neutral-400 text-xs italic">Textfeld</span>}
          </div>
        )}
        <DeleteBtn isSelected={isSelected} onDelete={onDelete} />
      </div>
    );
  }

  if (ann.type === 'checkbox') {
    return (
      <div
        className={`absolute group flex items-center justify-center ${selectionRing} rounded`}
        style={{ left: ann.x, top: ann.y, width: ann.size, height: ann.size }}
        onMouseDown={onMouseDown}
        onClick={(e) => { e.stopPropagation(); onToggle(e); }}
      >
        <div
          className={`w-full h-full rounded border-2 flex items-center justify-center cursor-pointer transition-colors ${
            ann.checked ? 'bg-green-100 border-green-500' : 'bg-white border-neutral-500 hover:border-primary-400'
          }`}
        >
          {ann.checked && <CheckIcon className="h-3.5 w-3.5 text-green-600 stroke-[3]" />}
        </div>
        <DeleteBtn isSelected={isSelected} onDelete={onDelete} />
      </div>
    );
  }

  if (ann.type === 'signature') {
    return (
      <div
        className={`absolute group ${selectionRing} rounded`}
        style={{ left: ann.x, top: ann.y, width: ann.w, height: ann.h }}
        onMouseDown={onMouseDown}
      >
        <img
          src={ann.imageData}
          alt="Unterschrift"
          className="w-full h-full object-contain rounded cursor-move"
          draggable={false}
        />
        <DeleteBtn isSelected={isSelected} onDelete={onDelete} />
      </div>
    );
  }

  return null;
}

function DeleteBtn({ isSelected, onDelete }) {
  if (!isSelected) return null;
  return (
    <button
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onDelete}
      className="absolute -top-3 -right-3 bg-rose-500 hover:bg-rose-600 text-white rounded-full p-0.5 shadow z-10"
    >
      <TrashIcon className="h-3 w-3" />
    </button>
  );
}

export default PdfFiller;
