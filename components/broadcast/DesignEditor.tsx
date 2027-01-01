'use client';

import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { EditorRef } from 'react-email-editor';
import { toast } from 'sonner';
import { FiEye, FiMaximize2, FiMinimize2 } from 'react-icons/fi';
import type { EmailContent } from '@/types/broadcast';
import IconButton from '@/components/ui/IconButton';
import Section from '@/components/ui/Section';

const EmailEditor = dynamic(() => import('react-email-editor'), { ssr: false });
type Editor = NonNullable<EditorRef['editor']>;
export interface DesignHandle { read: () => Promise<EmailContent> }

const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
const FONTS = [
  { label: 'Inter', value: "'Inter', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap' },
  { label: 'Roboto', value: "'Roboto', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap' },
  { label: 'Outfit', value: "'Outfit', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap' },
  { label: 'Playfair Display', value: "'Playfair Display', serif", url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&display=swap' },
];

async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  body.append('upload_preset', PRESET || '');
  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body });
  const data = await response.json();
  if (!response.ok || !data.secure_url) throw new Error('refused');
  return data.secure_url;
}

interface Props { ref: React.Ref<DesignHandle>; start: unknown; dark: boolean; onChange: (design: unknown) => void }

/** The drag and drop email editor. Every change is handed on, so nothing is lost on another page. */
export default function DesignEditor({ ref, start, dark, onChange }: Props) {
  const editor = useRef<Editor | null>(null);
  const [ready, setReady] = useState(false);
  const [full, setFull] = useState(false);

  useEffect(() => {
    if (!full) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setFull(false); };
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = before;
      document.removeEventListener('keydown', onKey);
    };
  }, [full]);

  useImperativeHandle(ref, () => ({
    read: () => new Promise((resolve, reject) => {
      if (!editor.current) { reject(new Error('The email editor is still loading.')); return; }
      editor.current.exportHtml((data) => resolve({ html: data.html, design: data.design }));
    }),
  }), []);

  const onReady = (loaded: Editor) => {
    editor.current = loaded;
    if (start) loaded.loadDesign(start as Parameters<Editor['loadDesign']>[0]);
    loaded.addEventListener('design:updated', () => loaded.saveDesign((design: unknown) => onChange(design)));
    if (CLOUD && PRESET) {
      loaded.registerCallback('image', (file: { attachments: File[] }, done: (result: { progress: number; url?: string }) => void) => {
        uploadImage(file.attachments[0])
          .then((url) => done({ progress: 100, url }))
          .catch(() => { toast.error('The picture could not be uploaded.'); done({ progress: 100, url: '' }); });
      });
    }
    setReady(true);
  };

  return (
    <Section
      title="Email"
      flush
      // Only the classes change: moving the editor to another place in the page would load it again and lose its undo steps
      className={full ? 'fixed inset-0 z-50 rounded-none border-0' : ''}
      action={
        <div className="flex items-center gap-1">
          <IconButton icon={FiEye} label="Preview" tone="plain" disabled={!ready} onClick={() => editor.current?.showPreview({ device: 'desktop' })} />
          <IconButton icon={full ? FiMinimize2 : FiMaximize2} label={full ? 'Exit full screen' : 'Full screen'} tone="plain" onClick={() => setFull(!full)} />
        </div>
      }
    >
      <p className={`border-b border-line px-4 py-2 text-xs text-ink-3 md:hidden ${full ? 'hidden' : ''}`}>The editor needs a wide screen. Turn the phone, or write the email on a computer.</p>
      <div className={`relative overflow-x-auto ${full ? 'h-[calc(100dvh-3.5rem)]' : 'h-[calc(100dvh-9rem)] min-h-[600px]'}`}>
        {!ready && <div role="status" aria-label="Loading the email editor" className="skeleton absolute inset-3 rounded-lg" />}
        {/* `flex` gives the editor a real height. Without it, its frame falls back to 150 pixels */}
        <div className="flex h-full min-w-[760px]">
          <EmailEditor onReady={onReady} minHeight="100%" options={{ displayMode: 'email', appearance: { theme: dark ? 'modern_dark' : 'modern_light' }, fonts: { showDefaultFonts: true, customFonts: FONTS } }} />
        </div>
      </div>
    </Section>
  );
}
