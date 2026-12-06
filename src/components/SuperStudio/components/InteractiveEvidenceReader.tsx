import React, { useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

export interface EvidenceAnnotation {
  id: string;
  text: string;
  tag: string;
  from: number;
  to: number;
}

interface InteractiveEvidenceReaderProps {
  initialHtml: string;
  onEvidenceChange?: (items: EvidenceAnnotation[]) => void;
}

/**
 * Tiptap tabanlı metin içi kanıt cümlesi seçme ve not alma bileşeni.
 */
export const InteractiveEvidenceReader: React.FC<InteractiveEvidenceReaderProps> = ({
  initialHtml,
  onEvidenceChange,
}) => {
  const [evidences, setEvidences] = useState<EvidenceAnnotation[]>([]);

  const editor = useEditor({
    extensions: [StarterKit],
    content: initialHtml,
    editable: false,
  });

  const handleCaptureSelection = (tag: string) => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    if (from === to) return;

    const selectedText = editor.state.doc.textBetween(from, to, ' ').trim();
    if (!selectedText) return;

    const next: EvidenceAnnotation[] = [
      ...evidences,
      {
        id: `${Date.now()}-${evidences.length}`,
        text: selectedText,
        tag,
        from,
        to,
      },
    ];
    setEvidences(next);
    onEvidenceChange?.(next);
  };

  if (!editor) return null;

  return (
    <div className="space-y-3 font-lexend">
      <div className="print:hidden flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400">Metinden kanıt seçip etiketle:</span>
        <button
          type="button"
          onClick={() => handleCaptureSelection('Ana Fikir')}
          className="px-2.5 py-1 rounded-lg bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 text-xs hover:bg-indigo-600/30"
        >
          + Ana Fikir
        </button>
        <button
          type="button"
          onClick={() => handleCaptureSelection('Neden-Sonuç')}
          className="px-2.5 py-1 rounded-lg bg-teal-600/20 text-teal-300 border border-teal-500/30 text-xs hover:bg-teal-600/30"
        >
          + Neden-Sonuç
        </button>
        <button
          type="button"
          onClick={() => handleCaptureSelection('Kanıt Cümlesi')}
          className="px-2.5 py-1 rounded-lg bg-amber-600/20 text-amber-300 border border-amber-500/30 text-xs hover:bg-amber-600/30"
        >
          + Kanıt Cümlesi
        </button>
      </div>

      <div className="p-4 rounded-xl bg-white text-slate-900 border border-slate-200 leading-relaxed">
        <EditorContent editor={editor} />
      </div>

      {evidences.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-400">Seçilen Kanıtlar ({evidences.length})</div>
          <div className="grid gap-1.5">
            {evidences.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-2 p-2 rounded-lg bg-slate-800/60 border border-slate-700 text-xs text-slate-200"
              >
                <div>
                  <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold mr-2">
                    {ev.tag}
                  </span>
                  <span>“{ev.text}”</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
