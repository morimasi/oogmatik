import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  FilePlus2,
  Trash2,
} from 'lucide-react';
import { readSnapshotObjects, type HybridPage } from '../types/editor.types';
import { hasRichTextContent } from '../utils/objectAlignment';

export interface PageStripProps {
  pages: HybridPage[];
  activePageId: string;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onDuplicatePage: () => void;
  onDeletePage: () => void;
  onMovePage: (pageId: string, direction: 'up' | 'down') => void;
}

/**
 * Çok sayfalı belge şeridi (Canva / Word / PDF stüdyo standardı).
 * Tek tıkla sayfa değiştirme, yukarı/aşağı yeniden sıralama, çoğaltma, silme
 * ve baskı öncesi boş sayfa göstergesi sunar.
 */
export const PageStrip: React.FC<PageStripProps> = ({
  pages,
  activePageId,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
}) => {
  return (
    <div
      className="no-print flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[var(--border-color)] bg-[var(--bg-paper)]/85 px-3 py-1.5 backdrop-blur-sm custom-scrollbar"
      role="tablist"
      aria-label="Belge sayfaları"
    >
      {pages.map((page, index) => {
        const isActive = page.id === activePageId;
        const layerCount = readSnapshotObjects(page.canvas.json).length;
        const hasText = hasRichTextContent(page.doc);
        const isEmpty = layerCount === 0 && !hasText;

        return (
          <div
            key={page.id}
            role="tab"
            aria-selected={isActive}
            tabIndex={0}
            onClick={() => onSelectPage(page.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelectPage(page.id);
              }
            }}
            className={`group flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 text-[10px] transition-all ${
              isActive
                ? 'border-[var(--accent-color)] bg-[var(--accent-muted)] font-black text-[var(--accent-color)] shadow-sm'
                : 'border-[var(--border-color)] bg-[var(--bg-secondary)]/60 font-bold text-[var(--text-secondary)] hover:border-[var(--accent-color)]/60'
            }`}
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-md bg-[var(--bg-paper)] text-[9px] font-black">
              {index + 1}
            </span>
            <span className="max-w-[110px] truncate">{page.name}</span>
            {isEmpty ? (
              <span
                title="Boş sayfa"
                className="rounded bg-amber-500/15 px-1 py-0.2 text-[8px] font-black uppercase text-amber-600"
              >
                Boş
              </span>
            ) : (
              <span className="rounded bg-[var(--bg-paper)]/80 px-1 text-[8px] font-bold text-[var(--text-muted)]">
                {layerCount}
              </span>
            )}

            {isActive && (
              <span className="ml-0.5 flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMovePage(page.id, 'up');
                  }}
                  title="Sayfayı öne al"
                  aria-label="Sayfayı öne al"
                  className="flex h-4 w-4 items-center justify-center rounded hover:bg-[var(--bg-paper)] disabled:opacity-30"
                >
                  <ArrowUp size={10} />
                </button>
                <button
                  type="button"
                  disabled={index === pages.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMovePage(page.id, 'down');
                  }}
                  title="Sayfayı sona al"
                  aria-label="Sayfayı sona al"
                  className="flex h-4 w-4 items-center justify-center rounded hover:bg-[var(--bg-paper)] disabled:opacity-30"
                >
                  <ArrowDown size={10} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicatePage();
                  }}
                  title="Sayfayı çoğalt"
                  aria-label="Sayfayı çoğalt"
                  className="flex h-4 w-4 items-center justify-center rounded hover:bg-[var(--bg-paper)]"
                >
                  <Copy size={10} />
                </button>
                {pages.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeletePage();
                    }}
                    title="Sayfayı sil"
                    aria-label="Sayfayı sil"
                    className="flex h-4 w-4 items-center justify-center rounded hover:bg-rose-500/15 hover:text-rose-500"
                  >
                    <Trash2 size={10} />
                  </button>
                )}
              </span>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={onAddPage}
        title="Yeni sayfa ekle"
        aria-label="Yeni sayfa ekle"
        className="flex h-7 shrink-0 items-center gap-1 rounded-xl border border-dashed border-[var(--border-color)] px-2 text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
      >
        <FilePlus2 size={12} /> Sayfa Ekle
      </button>
    </div>
  );
};

export default PageStrip;
