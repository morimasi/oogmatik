import React from 'react';

export interface StudentCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  icon?: string;
  showBorder?: boolean;
  elevated?: boolean;
}

export function StudentCard({ title, subtitle, children, icon = 'fa-user-graduate', showBorder = true, elevated = false }: StudentCardProps) {
  const borderClass = showBorder ? 'border-[var(--border-color)]' : '';
  const bgClass = elevated ? 'bg-[var(--bg-elevated)]' : 'bg-[var(--bg-paper)]';
  const shadowClass = elevated ? 'shadow-md' : 'shadow-sm';

  return (
    <div className={`rounded-xl ${borderClass} ${bgClass} ${shadowClass} transition-all hover:border-[var(--accent-color)]/30 ${!elevated ? 'bg-opacity-80' : ''}`}>
      {icon && (
        <div className={`flex items-center gap-2 px-4 py-3 border-b border-[var(--border-color)] ${!elevated ? 'bg-[var(--bg-secondary)]' : ''}`}>
          <i className={`fa-solid ${icon} text-[var(--accent-color)] text-lg`}></i>
          <span className="text-[11px] font-bold text-[var(--text-primary)] uppercase tracking-wider">{title}</span>
        </div>
      )}
      <div className="p-4">
        {children}
      </div>
    </div>
  );
}

export default StudentCard;
