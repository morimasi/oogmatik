import React from 'react';

export interface ModuleHeaderProps {
  title: string;
  subtitle?: string;
  icon?: string;
  actions?: React.ReactNode;
}

/** Modül başlık bandı: başlık, alt başlık ve sağ aksiyonlar için tek düzen. */
export const ModuleHeader: React.FC<ModuleHeaderProps> = ({
  title,
  subtitle,
  icon,
  actions,
}) => {
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-muted)] text-[var(--accent-color)] flex items-center justify-center shrink-0">
            <i className={`${icon} text-sm`}></i>
          </div>
        )}
        <div className="min-w-0">
          <h3 className="font-bold text-base tracking-tight text-[var(--text-primary)] uppercase leading-tight">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[11px] font-medium text-[var(--text-muted)] mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-1.5 flex-wrap">{actions}</div>}
    </div>
  );
};
