import React from 'react';

export interface SkeletonListProps {
  rows?: number;
  label?: string;
}

/** Yükleme sırasında boş ekran yerine iskelet satırları gösterir. */
export const SkeletonList: React.FC<SkeletonListProps> = ({ rows = 4, label = 'Yükleniyor...' }) => {
  return (
    <div className="space-y-2" role="status" aria-live="polite" aria-label={label}>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] animate-pulse"
        >
          <div className="w-9 h-9 rounded-lg bg-[var(--bg-secondary)] shrink-0"></div>
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-[var(--bg-secondary)]"></div>
            <div className="h-2.5 w-1/2 rounded bg-[var(--bg-secondary)]"></div>
          </div>
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
};
