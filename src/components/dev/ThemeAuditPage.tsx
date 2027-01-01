import React, { useState } from 'react';

const THEMES = [
  'light', 'light-warm', 'light-cool', 'light-rose', 'light-lavender', 'light-sage',
  'dark', 'anthracite-gold', 'anthracite-cyber', 'space', 'nature', 'ocean', 'slate-pro',
  'midnight', 'graphite', 'pearl', 'sapphire-light', 'sapphire-mid', 'sapphire-soft',
  'emerald-light', 'emerald-mid', 'emerald-soft', 'amethyst-light', 'amethyst-mid',
  'amethyst-soft', 'coral-light', 'coral-mid', 'coral-soft', 'sandstone-light',
  'sandstone-mid', 'sandstone-soft',
];

export function ThemeAuditPage() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] p-6">
      <h1 className="text-2xl font-black mb-4">Tema Denetim Sayfası (Dev Only)</h1>
      <p className="text-sm text-[var(--text-muted)] mb-6">
        Tüm temaları yan yana görüntüleyin. Yazdırma ve ön izleme yüzeyleri etkilenmez.
      </p>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {THEMES.map((theme) => (
          <div
            key={theme}
            className={`rounded-xl border border-[var(--border-color)] p-4 cursor-pointer transition-all hover:scale-[1.02] ${
              selected === theme ? 'ring-2 ring-[var(--accent-color)]' : ''
            }`}
            onClick={() => setSelected(theme)}
          >
            <div className={`theme-${theme} rounded-lg p-3 bg-[var(--bg-primary)]`}>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                {theme}
              </p>
              <p className="text-sm font-bold text-[var(--text-primary)]">Örnek Metin</p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">İkincil metin</p>
              <div className="flex gap-2 mt-2">
                <span className="px-2 py-1 rounded bg-[var(--accent-color)] text-white text-[10px] font-bold">
                  Vurgu
                </span>
                <span className="px-2 py-1 rounded bg-[var(--bg-secondary)] text-[var(--text-primary)] text-[10px] border border-[var(--border-color)]">
                  İkincil
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {selected && (
        <div className="mt-6 p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)]">
          <p className="text-sm font-bold">Seçili tema: {selected}</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Tarayıcı konsolunda: document.documentElement.className = 'theme-{selected}'
          </p>
        </div>
      )}
    </div>
  );
}

export default ThemeAuditPage;
