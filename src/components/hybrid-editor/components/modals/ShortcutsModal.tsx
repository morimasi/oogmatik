import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: Array<{
  title: string;
  items: Array<{ keys: string; label: string }>;
}> = [
  {
    title: 'Genel',
    items: [
      { keys: 'Ctrl + Z', label: 'Geri al' },
      { keys: 'Ctrl + Y', label: 'Yinele' },
      { keys: 'Ctrl + S', label: 'Taslağı hemen kaydet' },
      { keys: 'Ctrl + V', label: 'Görsel veya SVG yapıştır' },
      { keys: '?', label: 'Kısayol rehberini aç / kapat' },
    ],
  },
  {
    title: 'Araçlar',
    items: [
      { keys: 'V', label: 'Seçim aracı' },
      { keys: 'P / H', label: 'Kalem / Fosforlu vurgu' },
      { keys: 'R / O / T / Y', label: 'Dikdörtgen / Elips / Üçgen / Yıldız' },
      { keys: 'L / A / Shift+A', label: 'Çizgi / Ok / Çift yönlü ok' },
      { keys: 'M / N', label: 'Metin kutusu / Yapışkan not' },
    ],
  },
  {
    title: 'Seçim & Düzen',
    items: [
      { keys: 'Ctrl + A', label: 'Tüm nesneleri seç (çizim/tahta)' },
      { keys: 'Ctrl + D', label: 'Seçili nesneleri çoğalt' },
      { keys: 'Del / Backspace', label: 'Seçili nesneleri sil' },
      { keys: 'Ok tuşları', label: '1px kaydır (Shift: 10px)' },
      { keys: 'Esc', label: 'Seçimi temizle / aracı kapat' },
    ],
  },
  {
    title: 'Görünüm',
    items: [
      { keys: 'Ctrl + Tekerlek', label: 'Yakınlaştır / uzaklaştır' },
      { keys: 'Ctrl + 0', label: 'Sayfaya sığdır' },
      { keys: 'Space + Sürükle', label: 'Sınırsız tahtada kaydır' },
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  React.useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Klavye kısayolları"
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] text-[var(--text-primary)] shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
              <Keyboard size={18} />
            </span>
            <div>
              <h3 className="text-sm font-black tracking-tight">Klavye Kısayolları</h3>
              <p className="text-[10px] font-bold text-[var(--text-muted)]">
                Hibrit Belge &amp; Vektör Stüdyosu hızlı kullanım rehberi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
        </header>

        <div className="grid gap-4 p-4 sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <section
              key={group.title}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/40 p-3"
            >
              <h4 className="mb-2 text-[9px] font-black uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {group.title}
              </h4>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li key={item.keys} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-[var(--text-secondary)]">{item.label}</span>
                    <kbd className="shrink-0 rounded-md border border-[var(--border-color)] bg-[var(--bg-paper)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-primary)]">
                      {item.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ShortcutsModal;
