'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FiUploadCloud } from 'react-icons/fi';
import { secondary } from '@/components/ui/styles';

const MAX_MB = 5;
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export default function PosterUpload({ currentPosterUrl, onFileSelect }: { currentPosterUrl?: string; onFileSelect: (file: File | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState('');
  const [over, setOver] = useState(false);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const choose = (file: File | null) => {
    if (input.current) input.current.value = '';
    setProblem('');
    if (file && !TYPES.includes(file.type)) { setProblem('Choose a PNG, JPG or WEBP image.'); return; }
    if (file && file.size > MAX_MB * 1024 * 1024) { setProblem(`This image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${MAX_MB} MB.`); return; }
    setPreview(file ? URL.createObjectURL(file) : null);
    onFileSelect(file);
  };
  const shown = preview || currentPosterUrl;

  return (
    <div
      onDragOver={(event) => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => { event.preventDefault(); setOver(false); choose(event.dataTransfer.files[0] || null); }}
      className={`flex flex-wrap items-center gap-4 rounded-lg border border-dashed p-4 ${over ? 'border-accent bg-accent-soft' : 'border-line-strong'}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a local preview or a signed address */}
      {shown && <img src={shown} alt="Poster" className="h-32 w-24 rounded-md border border-line object-cover" />}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} onClick={() => input.current?.click()}><FiUploadCloud size={15} /> {shown ? 'Choose another' : 'Choose a poster'}</button>
          {preview && <button type="button" className={secondary} onClick={() => choose(null)}>Undo</button>}
        </div>
        {problem ? <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">{problem}</p> : <p className="text-xs text-ink-3">PNG, JPG or WEBP, up to {MAX_MB} MB. It is uploaded when you save.</p>}
      </div>
      <input ref={input} type="file" accept={TYPES.join(',')} className="hidden" onChange={(event) => choose(event.target.files?.[0] || null)} />
    </div>
  );
}
