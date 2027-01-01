import React from 'react';

export interface StudentButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  icon?: string;
}

export function StudentButton({ variant = 'primary', size = 'md', children, onClick, disabled = false, icon }: StudentButtonProps) {
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-[11px]',
    md: 'px-4 py-2 text-[12px]',
    lg: 'px-6 py-3 text-[13px]',
  }[size];

  const variantClasses = {
    primary: 'bg-[var(--accent-color)] text-white hover:bg-[var(--accent-hover)] border border-[var(--accent-color)]',
    secondary: 'bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-paper)] border border-[var(--border-color)]',
    ghost: 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] border border-transparent',
    outline: 'bg-transparent text-[var(--accent-color)] hover:bg-[var(--accent-muted)] border border-[var(--accent-color)]',
  }[variant];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${sizeClasses} ${variantClasses} rounded-lg font-bold uppercase tracking-wider transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 justify-center`}
    >
      {icon && <i className={`fa-solid ${icon} text-[11px]`}></i>}
      {children}
    </button>
  );
}

export default StudentButton;
