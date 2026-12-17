import React, { useEffect, useRef, useState } from 'react';
import { Previewer } from 'pagedjs';
import { jsPDF } from 'jspdf';
import { saveAs } from 'file-saver';
import type { ContentBlock } from '../../types/activityStudio';
import { buildStudioDocxBlob } from '../../services/activityStudio/docxExporter';
import {
  generateActivityQrCode,
  type MazeCell,
  type SudokuResult,
  type WordSearchResult,
} from '../../services/activityStudio/puzzleEngines';

interface PagedA4PreviewProps {
  title: string;
  blocks: ContentBlock[];
  pedagogicalNote?: string;
}

/**
 * Paged.js ile A4 sayfalama önizlemesi ve jsPDF ile KVKK-güvenli vektörel PDF çıktısı.
 */
export const PagedA4Preview: React.FC<PagedA4PreviewProps> = ({
  title,
  blocks,
  pedagogicalNote,
}) => {
  const sourceRef = useRef<HTMLDivElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    void generateActivityQrCode(`bdmind://ues/${encodeURIComponent(title || 'etkinlik')}`)
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [title]);

  useEffect(() => {
    const container = previewContainerRef.current;
    const source = sourceRef.current;
    if (!container || !source) return;

    container.innerHTML = '';
    const previewer = new Previewer();
    const htmlContent = source.innerHTML;

    void previewer
      .preview(htmlContent, [], container)
      .catch(() => {
        container.innerHTML = htmlContent;
      });
  }, [blocks, title, pedagogicalNote]);

  const handleExportPdf = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // KVKK Madde 6: PDF metadata'sında öğrenci adı/tanı/skor birleştirilmez
    doc.setProperties({
      title: 'bdmind Etkinlik Çalışma Kâğıdı',
      subject: 'Kişiselleştirilmiş Eğitim Materyali',
      creator: 'bdmind Ultra Etkinlik Stüdyosu',
    });

    doc.setFontSize(16);
    doc.text(title || 'Çalışma Kâğıdı', 20, 22);
    if (qrDataUrl) {
      doc.addImage(qrDataUrl, 'PNG', 170, 12, 22, 22);
    }

    let yOffset = 36;
    blocks.forEach((block, index) => {
      if (yOffset > 270) {
        doc.addPage();
        yOffset = 20;
      }
      const text =
        typeof block.content === 'string' ? block.content : `Etkinlik Bloğu ${index + 1}`;
      const lines = doc.splitTextToSize(text, 170) as string[];
      doc.setFontSize(block.type === 'title' ? 14 : 11);
      doc.text(lines, 20, yOffset);
      yOffset += lines.length * 6 + 6;
    });

    doc.save('bdmind-etkinlik.pdf');
  };

  const handleExportDocx = async () => {
    const blob = await buildStudioDocxBlob(title, blocks, pedagogicalNote);
    saveAs(blob, 'bdmind-etkinlik.docx');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600">
          A4 Baskı Önizleme (Lexend / Paged.js)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExportDocx()}
            className="rounded-xl border border-indigo-600 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
          >
            Word (.docx) İndir
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            A4 PDF İndir
          </button>
        </div>
      </div>

      <div ref={sourceRef} className="hidden">
        <div style={{ fontFamily: 'Lexend, sans-serif', padding: '15mm' }}>
          <h1 style={{ fontSize: '18pt', marginBottom: '8mm' }}>{title}</h1>
          {blocks.map((block) => {
            const ws = block.style?.wordSearch as WordSearchResult | undefined;
            const sudoku = block.style?.sudoku as SudokuResult | undefined;
            const maze = block.style?.maze as MazeCell[][] | undefined;

            return (
              <div
                key={block.id}
                style={{ breakInside: 'avoid', marginBottom: '6mm', fontSize: '11pt' }}
              >
                <div style={{ marginBottom: '3mm' }}>
                  {typeof block.content === 'string' ? block.content : ''}
                </div>

                {ws && (
                  <table style={{ borderCollapse: 'collapse', marginTop: '2mm' }}>
                    <tbody>
                      {ws.grid.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              style={{
                                width: '7mm',
                                height: '7mm',
                                border: '1px solid #94A3B8',
                                textAlign: 'center',
                                fontWeight: 600,
                              }}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {sudoku && (
                  <table style={{ borderCollapse: 'collapse', marginTop: '2mm' }}>
                    <tbody>
                      {Array.from({ length: 9 }).map((_, rIdx) => (
                        <tr key={rIdx}>
                          {Array.from({ length: 9 }).map((__, cIdx) => {
                            const val = sudoku.board[rIdx * 9 + cIdx];
                            return (
                              <td
                                key={cIdx}
                                style={{
                                  width: '8mm',
                                  height: '8mm',
                                  border: '1px solid #475569',
                                  textAlign: 'center',
                                  fontWeight: 600,
                                }}
                              >
                                {val ?? ''}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {maze && (
                  <div style={{ fontSize: '9pt', color: '#475569' }}>
                    Labirent Izgarası ({maze.length}×{maze[0]?.length ?? 0}) baskıya hazır.
                  </div>
                )}
              </div>
            );
          })}
          {pedagogicalNote && (
            <div
              style={{
                marginTop: '10mm',
                padding: '4mm',
                borderTop: '1px solid #CBD5E1',
                fontSize: '9pt',
                color: '#475569',
              }}
            >
              <strong>Öğretmen Notu:</strong> {pedagogicalNote}
            </div>
          )}
        </div>
      </div>

      <div
        ref={previewContainerRef}
        className="min-h-[420px] rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      />
    </div>
  );
};
