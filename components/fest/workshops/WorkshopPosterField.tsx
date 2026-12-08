'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import toast from 'react-hot-toast';
import { FiImage, FiRefreshCw, FiTrash2, FiUploadCloud } from 'react-icons/fi';
import type { WorkshopPosterContentType } from '@/types/workshops';
import { festGhostButton, festMuted } from '../styles';
import { POSTER_CONTENT_TYPES, POSTER_MAX_BYTES, isPosterContentType } from './workshopUtils';

export type PosterValue =
  | { kind: 'none' }
  | { kind: 'saved'; key: string; url: string | null }
  | { kind: 'file'; file: File; contentType: WorkshopPosterContentType; preview: string };

interface WorkshopPosterFieldProps {
  value: PosterValue;
  dark: boolean;
  disabled: boolean;
  onChange: (value: PosterValue) => void;
}

const formatSize = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(bytes < 1024 * 1024 ? 2 : 1)} MB`;

export default function WorkshopPosterField({ value, dark, disabled, onChange }: WorkshopPosterFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const pick = (file: File | undefined) => {
    if (!file || disabled) return;
    const contentType = file.type;
    if (!isPosterContentType(contentType)) {
      toast.error('Use a PNG, JPG or WEBP image');
      return;
    }
    if (file.size > POSTER_MAX_BYTES) {
      toast.error(`The poster is ${formatSize(file.size)}. Keep it under 5 MB.`);
      return;
    }
    onChange({ kind: 'file', file, contentType, preview: URL.createObjectURL(file) });
  };

  const browse = () => {
    if (disabled) return;
    if (inputRef.current) inputRef.current.value = '';
    inputRef.current?.click();
  };

  const onDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    pick(event.dataTransfer.files[0]);
  };

  const previewUrl = value.kind === 'file' ? value.preview : value.kind === 'saved' ? value.url : null;
  const hasPoster = value.kind !== 'none';

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept={POSTER_CONTENT_TYPES.join(',')}
        className="hidden"
        onChange={(event) => pick(event.target.files?.[0])}
      />
      {hasPoster ? (
        <div className={`flex flex-col sm:flex-row gap-4 p-3 rounded-xl border ${dark ? 'border-gray-700 bg-gray-900/60' : 'border-gray-200 bg-gray-50'}`}>
          <div className={`relative w-28 aspect-[3/4] rounded-lg overflow-hidden border shrink-0 ${dark ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-white'}`}>
            {previewUrl ? (
              <Image src={previewUrl} alt="Workshop poster preview" fill unoptimized sizes="112px" className="object-cover" />
            ) : (
              <div className={`absolute inset-0 flex items-center justify-center ${festMuted(dark)}`}>
                <FiImage size={22} />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            {value.kind === 'file' ? (
              <>
                <p className="text-sm font-semibold truncate" title={value.file.name}>{value.file.name}</p>
                <p className={`text-xs ${festMuted(dark)}`}>{formatSize(value.file.size)} · Uploads when you save</p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold">Current poster</p>
                <p className={`text-xs font-mono break-all ${festMuted(dark)}`}>{value.kind === 'saved' ? value.key : ''}</p>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={browse} disabled={disabled} className={festGhostButton(dark)}>
                <FiRefreshCw size={13} /> Replace
              </button>
              <button
                type="button"
                onClick={() => onChange({ kind: 'none' })}
                disabled={disabled}
                className={`${festGhostButton(dark)} hover:text-rose-500`}
              >
                <FiTrash2 size={13} /> Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          onClick={browse}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              browse();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center gap-2 p-6 rounded-xl border-2 border-dashed text-center transition-colors outline-none focus-visible:border-violet-500 ${
            disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
          } ${
            dragOver
              ? 'border-violet-500 bg-violet-500/10'
              : dark
              ? 'border-gray-700 hover:border-gray-600 bg-gray-900/40'
              : 'border-gray-300 hover:border-gray-400 bg-gray-50'
          }`}
        >
          <FiUploadCloud size={26} className={festMuted(dark)} />
          <p className="text-sm font-semibold">Drop a poster here or click to browse</p>
          <p className={`text-xs ${festMuted(dark)}`}>PNG, JPG or WEBP up to 5 MB. Optional, you can add it later.</p>
        </div>
      )}
    </div>
  );
}
