import React from 'react';
import { StudentModal } from './StudentModal';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'default';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Silme ve arşivleme gibi geri alınamayan işlemler için ortak onay penceresi. */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Onayla',
  cancelLabel = 'Vazgeç',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <StudentModal
      open={open}
      onClose={loading ? () => undefined : onCancel}
      title={title}
      icon={tone === 'danger' ? 'fa-solid fa-triangle-exclamation' : 'fa-solid fa-circle-question'}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] transition-all disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-5 py-2 text-[11px] font-bold uppercase tracking-wider rounded-xl text-white transition-all disabled:opacity-50 flex items-center gap-2 ${
              tone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[var(--accent-color)] hover:opacity-90'
            }`}
          >
            {loading && <i className="fa-solid fa-spinner fa-spin text-xs"></i>}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">{description}</p>
    </StudentModal>
  );
};
