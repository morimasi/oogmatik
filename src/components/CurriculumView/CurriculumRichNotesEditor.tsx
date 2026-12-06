import React from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

interface CurriculumRichNotesEditorProps {
    initialContent?: string;
    onChange?: (html: string) => void;
    readOnly?: boolean;
}

export const CurriculumRichNotesEditor: React.FC<CurriculumRichNotesEditorProps> = ({
    initialContent = '<p>Öğrenci gözlem ve BEP notlarını buraya yazabilirsiniz...</p>',
    onChange,
    readOnly = false,
}) => {
    const editor = useEditor({
        extensions: [StarterKit],
        content: initialContent,
        editable: !readOnly,
        onUpdate: ({ editor: ed }) => {
            onChange?.(ed.getHTML());
        },
    });

    if (!editor) return null;

    return (
        <div className="rounded-[1.5rem] border border-white/15 bg-slate-900/60 backdrop-blur-xl p-4 font-['Lexend'] text-slate-100">
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-2">
                Klinik Gözlem & BEP Notları
            </div>
            <EditorContent
                editor={editor}
                className="prose prose-invert prose-sm max-w-none focus:outline-none min-h-[110px]"
            />
        </div>
    );
};
