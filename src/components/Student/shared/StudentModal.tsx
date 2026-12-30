import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface StudentModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: React.ReactNode;
  children: React.ReactNode;
  bodyClassName?: string;
}

const SIZE_CLASS: Record<NonNullable<StudentModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

/**
 * Öğrencilerim modülleri için ortak modal kabuğu.
 * Portal, role=dialog, aria-modal, Esc ile kapanma ve odak tuzağı sağlar.
 */
export const StudentModal: React.FC<StudentModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon = 'fa-solid fa-window-maximize',
  size = 'md',
  footer,
  children,
  bodyClassName = '',
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const previousActive = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusFirst = () => {
      const node = dialogRef.current;
      if (!node) return;
      const focusable = node.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (focusable || node).focus();
    };
    focusFirst();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;

      const node = dialogRef.current;
      if (!node) return;
      const focusable = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
      if (focusable.length === 0) {
        event.preventDefault();
        node.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === node)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActive?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 font-['Lexend']"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`bg-[var(--bg-paper)] rounded-2xl shadow-2xl w-full ${SIZE_CLASS[size]} border border-[var(--border-color)] flex flex-col max-h-[90vh] outline-none animate-in fade-in zoom-in-95 duration-200`}
      >
        <div className="p-4 border-b border-[var(--border-color)] flex justify-between items-center gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[var(--accent-muted)] text-[var(--accent-color)] flex items-center justify-center shrink-0">
              <i className={`${icon} text-xs`}></i>
            </div>
            <div className="min-w-0">
              <h3
                id={titleId}
                className="font-bold text-sm text-[var(--text-primary)] uppercase tracking-tight truncate"
              >
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-8 h-8 rounded-full hover:bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] transition-all shrink-0"
          >
            <i className="fa-solid fa-times text-xs"></i>
          </button>
        </div>

        <div className={`p-4 overflow-y-auto flex-1 custom-scrollbar ${bodyClassName}`}>
          {children}
        </div>

        {footer && (
          <div className="p-4 border-t border-[var(--border-color)] flex justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
