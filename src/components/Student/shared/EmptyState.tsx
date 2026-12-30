import React from 'react';

export interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

/** Boş veri durumları için ortak ekran. Boş beyaz alan bırakmaz. */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'fa-solid fa-folder-open',
  title,
  description,
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-[var(--bg-paper)]/40 rounded-xl border border-dashed border-[var(--border-color)]">
      <div className="w-12 h-12 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center mb-3">
        <i className={`${icon} text-xl text-[var(--text-muted)] opacity-60`}></i>
      </div>
      <p className="font-bold text-[13px] text-[var(--text-secondary)]">{title}</p>
      {description && (
        <p className="text-[12px] text-[var(--text-muted)] mt-1 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
