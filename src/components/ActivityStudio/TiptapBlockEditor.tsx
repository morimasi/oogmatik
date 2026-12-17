import React from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

interface TiptapBlockEditorProps {
  initialContent: string;
  onChange: (htmlOrText: string) => void;
  readOnly?: boolean;
}

/**
 * Lexend font kilitli, disleksi dostu Tiptap v3 blok içerik editörü.
 */
export const TiptapBlockEditor: React.FC<TiptapBlockEditorProps> = ({
  initialContent,
  onChange,
  readOnly = false,
}) => {
  const editor = useEditor({
    extensions: [StarterKit],
    content: initialContent,
    editable: !readOnly,
    onUpdate: ({ editor: current }) => {
      onChange(current.getText());
    },
    editorProps: {
      attributes: {
        class:
          'prose prose-sm max-w-none focus:outline-none min-h-[72px] p-3 rounded-xl border border-slate-200 bg-white text-slate-900',
        style: 'font-family: Lexend, sans-serif; line-height: 1.7;',
      },
    },
  });

  if (!editor) {
    return null;
  }

  return (
    <div className="w-full" data-testid="ues-tiptap-editor">
      <EditorContent editor={editor} />
    </div>
  );
};
