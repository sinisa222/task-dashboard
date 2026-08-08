import React, { useRef, useState } from 'react';
import { XMarkIcon, TrashIcon } from '@heroicons/react/24/outline';

function SignaturePad({ onSave, onCancel }) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const lastPos = useRef(null);
  const [isEmpty, setIsEmpty] = useState(true);

  const getPos = (canvas, e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const pos = getPos(canvas, e);
    setIsDrawing(true);
    setIsEmpty(false);
    lastPos.current = pos;
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(canvas, e);
    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    lastPos.current = pos;
  };

  const endDraw = () => setIsDrawing(false);

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
  };

  const save = () => {
    if (isEmpty) return;
    onSave(canvasRef.current.toDataURL('image/png'));
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between p-5 border-b border-neutral-100">
          <h3 className="text-lg font-semibold text-neutral-800">Unterschrift zeichnen</h3>
          <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-500">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="border-2 border-dashed border-neutral-300 rounded-xl overflow-hidden bg-neutral-50 relative">
            <canvas
              ref={canvasRef}
              width={560}
              height={220}
              className="w-full cursor-crosshair touch-none"
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={endDraw}
              onMouseLeave={endDraw}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={endDraw}
            />
            {isEmpty && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-neutral-400 text-sm">Hier unterschreiben…</p>
              </div>
            )}
          </div>
          <div className="mt-1 h-px bg-neutral-300 mx-6" />
        </div>

        <div className="flex items-center justify-between px-5 pb-5">
          <button
            onClick={clear}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-50 text-sm"
          >
            <TrashIcon className="h-4 w-4" />
            Löschen
          </button>
          <div className="flex gap-2">
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-50 text-sm"
            >
              Abbrechen
            </button>
            <button
              onClick={save}
              disabled={isEmpty}
              className="px-4 py-2 rounded-xl bg-primary-500 text-white hover:bg-primary-600 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Einfügen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SignaturePad;
