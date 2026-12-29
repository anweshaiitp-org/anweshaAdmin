'use client';

import React from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from 'tiptap-markdown';
import { FiBold, FiItalic, FiList, FiMessageSquare, FiMinus } from 'react-icons/fi';

function Tool({ name, active = false, onClick, children }: { name: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={name} data-tip={name} aria-pressed={active} onClick={onClick}
      className={`flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 text-sm font-medium transition-colors ${active ? 'bg-accent-soft text-accent-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'}`}>
      {children}
    </button>
  );
}

function Tools({ editor }: { editor: Editor }) {
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h1: e.isActive('heading', { level: 1 }), h2: e.isActive('heading', { level: 2 }), h3: e.isActive('heading', { level: 3 }),
      bold: e.isActive('bold'), italic: e.isActive('italic'), bullets: e.isActive('bulletList'), numbers: e.isActive('orderedList'), quote: e.isActive('blockquote'),
    }),
  });
  const run = () => editor.chain().focus();
  return (
    <div className="flex flex-wrap gap-0.5 border-b border-line p-1.5">
      <Tool name="Large heading" active={on.h1} onClick={() => run().toggleHeading({ level: 1 }).run()}>H1</Tool>
      <Tool name="Medium heading" active={on.h2} onClick={() => run().toggleHeading({ level: 2 }).run()}>H2</Tool>
      <Tool name="Small heading" active={on.h3} onClick={() => run().toggleHeading({ level: 3 }).run()}>H3</Tool>
      <Tool name="Bold" active={on.bold} onClick={() => run().toggleBold().run()}><FiBold size={15} /></Tool>
      <Tool name="Italic" active={on.italic} onClick={() => run().toggleItalic().run()}><FiItalic size={15} /></Tool>
      <Tool name="Bullets" active={on.bullets} onClick={() => run().toggleBulletList().run()}><FiList size={16} /></Tool>
      <Tool name="Numbers" active={on.numbers} onClick={() => run().toggleOrderedList().run()}>1.</Tool>
      <Tool name="Quote" active={on.quote} onClick={() => run().toggleBlockquote().run()}><FiMessageSquare size={15} /></Tool>
      <Tool name="Line" onClick={() => run().setHorizontalRule().run()}><FiMinus size={16} /></Tool>
    </div>
  );
}

/** Text with headings, lists and quotes. Pasted Markdown is turned into formatted text. */
export default function TiptapEditor({ content, onChange }: { content: string; onChange: (content: string) => void }) {
  const editor = useEditor({
    extensions: [StarterKit, Markdown],
    content,
    immediatelyRender: false,
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
    editorProps: { attributes: { 'aria-label': 'Description', class: 'prose prose-sm max-w-none min-h-40 px-3.5 py-3 outline-none dark:prose-invert' } },
  });
  return (
    <div className="overflow-hidden rounded-lg border border-line-strong bg-surface transition-colors focus-within:border-accent">
      {editor && <Tools editor={editor} />}
      <div className="max-h-96 min-h-40 cursor-text overflow-y-auto" onClick={() => editor?.commands.focus()}><EditorContent editor={editor} /></div>
    </div>
  );
}
