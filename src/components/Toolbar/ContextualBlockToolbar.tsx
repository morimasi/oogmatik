import React from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Italic,
  Lock,
  LockOpen,
  Minus,
  Paintbrush,
  PanelRightOpen,
  Plus,
  RotateCcw,
  Trash2,
  Underline,
  X,
} from 'lucide-react';
import { useA4EditorStore } from '../../store/useA4EditorStore';
import {
  blockTypeIcon,
  blockTypeLabel,
  createBlock,
  findBlock,
} from '../../services/a4EditorService';
import type { WorksheetBlock, WorksheetData } from '../../types';

const TEXT_TYPES = new Set<WorksheetBlock['type']>([
  'header',
  'text',
  'question',
  'cloze_test',
  'logic_card',
  'footer_validation',
  'visual_clue_card',
  'table',
  'grid',
  'match_columns',
  'categorical_sorting',
  'dual_column',
]);

const INLINE_EDITABLE_TYPES = new Set<WorksheetBlock['type']>([
  'header',
  'text',
  'question',
  'cloze_test',
  'logic_card',
  'footer_validation',
  'visual_clue_card',
]);

const ALIGN_TYPES = new Set<WorksheetBlock['type']>([
  'header',
  'text',
  'question',
  'footer_validation',
  'image',
  'svg_shape',
  'match_columns',
  'categorical_sorting',
  'dual_column',
]);

const LINE_HEIGHTS = [1.2, 1.4, 1.6, 1.8, 2.0];

const QUICK_ADD_TYPES: Array<{ type: WorksheetBlock['type']; label: string; icon: string }> = [
  { type: 'text', label: 'Metin', icon: 'fa-align-left' },
  { type: 'question', label: 'Soru', icon: 'fa-circle-question' },
  { type: 'table', label: 'Tablo', icon: 'fa-table' },
  { type: 'image', label: 'Görsel', icon: 'fa-image' },
  { type: 'svg_shape', label: 'Sembol', icon: 'fa-shapes' },
  { type: 'dual_column', label: '2 Kolon', icon: 'fa-columns' },
  { type: 'neuro_marker', label: 'Nöro İşaret', icon: 'fa-eye' },
];

/**
 * Seçili çalışma kâğıdı bileşenine göre anında şekillenen bağlamsal Pro Toolbar.
 *
 * - Herhangi bir bileşene tıklandığında türüne özel (Tablo, Görsel, Metin, Soru,
 *   Sembol, Grid, Nöro İşaret vb.) canlı düzenleme araçlarını üst barda açar.
 * - Seçim yokken hızlı bileşen ekleme ve vektör moduna geçiş kısayollarını sunar.
 */
export const ContextualBlockToolbar: React.FC<{ worksheetData?: WorksheetData }> = ({
  worksheetData,
}) => {
  const vectorEditing = useA4EditorStore((s) => s.vectorEditing);
  const selectedBlockId = useA4EditorStore((s) => s.selectedBlockId);
  const selectedBlockIds = useA4EditorStore((s) => s.selectedBlockIds);
  const copiedStyle = useA4EditorStore((s) => s.copiedStyle);
  const updateBlockStyle = useA4EditorStore((s) => s.updateBlockStyle);
  const updateBlockContent = useA4EditorStore((s) => s.updateBlockContent);
  const applyBlockAction = useA4EditorStore((s) => s.applyBlockAction);
  const addCustomBlock = useA4EditorStore((s) => s.addCustomBlock);
  const setEditingBlockId = useA4EditorStore((s) => s.setEditingBlockId);
  const clearSelection = useA4EditorStore((s) => s.clearSelection);
  const setEditorOpen = useA4EditorStore((s) => s.setEditorOpen);
  const setEditorTab = useA4EditorStore((s) => s.setEditorTab);

  if (vectorEditing) return null;

  const entry =
    selectedBlockId && worksheetData ? findBlock(worksheetData, selectedBlockId) : null;
  const block = entry?.block;
  const ids = selectedBlockIds.length ? selectedBlockIds : block?.id ? [block.id] : [];

  if (!block) {
    return (
      <div className="w-full flex flex-wrap items-center gap-1.5 pt-1.5 mt-1 border-t border-[var(--border-color)]/60">
        <span className="text-[9px] font-black uppercase tracking-widest text-[var(--text-muted)] px-1">
          Hızlı Ekle:
        </span>
        {QUICK_ADD_TYPES.map((item) => (
          <button
            key={item.type}
            type="button"
            onClick={() => addCustomBlock(createBlock(item.type, {}))}
            className="flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-glass)]/60 px-2 text-[10px] font-bold text-[var(--text-secondary)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)] transition-colors"
          >
            <i className={`fa-solid ${item.icon} text-[10px]`}></i>
            <span>{item.label}</span>
          </button>
        ))}
        <span className="ml-auto hidden lg:inline text-[9px] font-medium text-[var(--text-muted)]">
          Düzenlemek için sayfadaki herhangi bir öğeye tıklayın
        </span>
      </div>
    );
  }

  const style = block.style ?? {};
  const content = (block.content ?? {}) as Record<string, unknown>;
  const isLegacyMirror = !!(block as unknown as { legacySource?: unknown }).legacySource;
  const isText = TEXT_TYPES.has(block.type);
  const isAlign = ALIGN_TYPES.has(block.type);
  const currentFontSize = typeof style.fontSize === 'number' ? style.fontSize : 14;
  const isBold = style.fontWeight === 'bold' || style.fontWeight === '700' || style.fontWeight === '800';
  const isItalic = style.fontStyle === 'italic';
  const isUnderline = style.textDecoration === 'underline';

  const patchStyle = (patch: Partial<NonNullable<WorksheetBlock['style']>>) => {
    if (!ids.length) return;
    updateBlockStyle(ids, patch);
  };

  const patchContent = (patch: Record<string, unknown>) => {
    if (!block.id) return;
    updateBlockContent(block.id, patch);
  };

  return (
    <div className="w-full flex flex-wrap items-center gap-1.5 pt-1.5 mt-1 border-t border-[var(--border-color)]/70">
      {/* Seçili Bileşen Rozeti */}
      <div className="flex items-center gap-1.5 rounded-xl border border-[var(--accent-color)]/40 bg-[var(--accent-muted)] px-2 py-1 text-[10px] font-black text-[var(--accent-color)]">
        <i className={`fa-solid ${blockTypeIcon(block.type)} text-[11px]`}></i>
        <span>{blockTypeLabel(block.type)}</span>
        {ids.length > 1 && <span className="opacity-75">({ids.length})</span>}
        <button
          type="button"
          title="Seçimi kapat"
          onClick={clearSelection}
          className="ml-0.5 rounded p-0.5 hover:bg-black/10"
        >
          <X size={11} />
        </button>
      </div>

      {/* Satır İçi Düzenle */}
      {INLINE_EDITABLE_TYPES.has(block.type) && block.id && (
        <button
          type="button"
          onClick={() => setEditingBlockId(block.id!)}
          className="flex h-7 items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-paper)] px-2 text-[10px] font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
        >
          <Edit3 size={12} /> Metni Düzenle
        </button>
      )}

      {/* Tipografi Kontrolleri */}
      {isText && (
        <div className="flex items-center gap-0.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 p-0.5">
          <button
            type="button"
            title="Punto küçült"
            onClick={() => patchStyle({ fontSize: Math.max(9, currentFontSize - 1) })}
            className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            <Minus size={11} />
          </button>
          <span className="min-w-[28px] text-center text-[10px] font-black text-[var(--text-primary)]">
            {currentFontSize}
          </span>
          <button
            type="button"
            title="Punto büyüt"
            onClick={() => patchStyle({ fontSize: Math.min(48, currentFontSize + 1) })}
            className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            <Plus size={11} />
          </button>

          <span className="mx-0.5 h-4 w-px bg-[var(--border-color)]" />

          <button
            type="button"
            title="Kalın"
            aria-pressed={isBold}
            onClick={() => patchStyle({ fontWeight: isBold ? 'normal' : 'bold' })}
            className={`flex h-6 w-6 items-center justify-center rounded-md ${
              isBold
                ? 'bg-[var(--accent-color)] text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <Bold size={12} />
          </button>
          <button
            type="button"
            title="İtalik"
            aria-pressed={isItalic}
            onClick={() => patchStyle({ fontStyle: isItalic ? 'normal' : 'italic' })}
            className={`flex h-6 w-6 items-center justify-center rounded-md ${
              isItalic
                ? 'bg-[var(--accent-color)] text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <Italic size={12} />
          </button>
          <button
            type="button"
            title="Altı çizili"
            aria-pressed={isUnderline}
            onClick={() => patchStyle({ textDecoration: isUnderline ? 'none' : 'underline' })}
            className={`flex h-6 w-6 items-center justify-center rounded-md ${
              isUnderline
                ? 'bg-[var(--accent-color)] text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <Underline size={12} />
          </button>
          <button
            type="button"
            title="Büyük / Normal Harf"
            aria-pressed={style.textTransform === 'uppercase'}
            onClick={() =>
              patchStyle({
                textTransform: style.textTransform === 'uppercase' ? 'none' : 'uppercase',
              })
            }
            className={`flex h-6 px-1 items-center justify-center rounded-md text-[9px] font-black ${
              style.textTransform === 'uppercase'
                ? 'bg-[var(--accent-color)] text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            TT
          </button>
          <select
            aria-label="Satır aralığı"
            title="Satır aralığı"
            value={typeof style.lineHeight === 'number' ? style.lineHeight : 1.6}
            onChange={(e) => patchStyle({ lineHeight: Number(e.target.value) })}
            className="h-6 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-1 text-[9px] font-bold outline-none"
          >
            {LINE_HEIGHTS.map((lh) => (
              <option key={lh} value={lh}>
                {lh}x
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Hizalama */}
      {isAlign && (
        <div className="flex items-center gap-0.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 p-0.5">
          {(
            [
              { val: 'left', icon: <AlignLeft size={12} />, label: 'Sola yasla' },
              { val: 'center', icon: <AlignCenter size={12} />, label: 'Ortala' },
              { val: 'right', icon: <AlignRight size={12} />, label: 'Sağa yasla' },
              { val: 'justify', icon: <AlignJustify size={12} />, label: 'İki yana yasla' },
            ] as const
          ).map((a) => (
            <button
              key={a.val}
              type="button"
              title={a.label}
              aria-pressed={style.textAlign === a.val}
              onClick={() => patchStyle({ textAlign: a.val })}
              className={`flex h-6 w-6 items-center justify-center rounded-md ${
                style.textAlign === a.val
                  ? 'bg-[var(--accent-color)] text-white'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
              }`}
            >
              {a.icon}
            </button>
          ))}
        </div>
      )}

      {/* Renkler & Kutu (Yazı, Zemin, Kenarlık, İç Boşluk) */}
      {!isLegacyMirror && (
        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 px-2 py-0.5">
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]" title="Yazı rengi">
            A
            <input
              type="color"
              value={typeof style.color === 'string' && style.color.startsWith('#') ? style.color : '#0f172a'}
              onChange={(e) => patchStyle({ color: e.target.value })}
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]" title="Zemin rengi">
            Zemin
            <input
              type="color"
              value={
                typeof style.backgroundColor === 'string' && style.backgroundColor.startsWith('#')
                  ? style.backgroundColor
                  : '#ffffff'
              }
              onChange={(e) => patchStyle({ backgroundColor: e.target.value })}
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]" title="Kenarlık rengi">
            Çerçeve
            <input
              type="color"
              value={
                typeof style.borderColor === 'string' && style.borderColor.startsWith('#')
                  ? style.borderColor
                  : '#cbd5e1'
              }
              onChange={(e) =>
                patchStyle({
                  borderColor: e.target.value,
                  borderWidth: typeof style.borderWidth === 'number' && style.borderWidth > 0 ? style.borderWidth : 2,
                })
              }
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]" title="İç boşluk (px)">
            Pad
            <input
              type="number"
              min={0}
              max={32}
              value={typeof style.padding === 'number' ? style.padding : 8}
              onChange={(e) => patchStyle({ padding: Math.max(0, Math.min(32, Number(e.target.value) || 0)) })}
              className="h-5 w-10 rounded bg-[var(--bg-secondary)] px-1 text-[9px] font-bold outline-none"
            />
          </label>
        </div>
      )}

      {/* Bileşen Türüne Özel Pro Araçlar */}
      {block.type === 'table' && (
        <div className="flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 px-1.5 py-0.5">
          <button
            type="button"
            onClick={() => {
              const rows = Array.isArray(content.rows) ? (content.rows as string[][]) : [];
              const colCount = Array.isArray(content.headers)
                ? (content.headers as unknown[]).length
                : rows[0]?.length || 2;
              patchContent({ rows: [...rows, Array(colCount).fill('')] });
            }}
            className="h-6 rounded-md px-1.5 text-[9px] font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            + Satır
          </button>
          <button
            type="button"
            onClick={() => {
              const headers = Array.isArray(content.headers) ? (content.headers as string[]) : [];
              const rows = Array.isArray(content.rows) ? (content.rows as string[][]) : [];
              patchContent({
                headers: [...headers, `Sütun ${headers.length + 1}`],
                rows: rows.map((r) => [...r, '']),
              });
            }}
            className="h-6 rounded-md px-1.5 text-[9px] font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            + Sütun
          </button>
          <button
            type="button"
            onClick={() => patchContent({ zebra: !content.zebra })}
            className={`h-6 rounded-md px-1.5 text-[9px] font-bold ${
              content.zebra
                ? 'bg-[var(--accent-color)] text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            Zebra
          </button>
        </div>
      )}

      {block.type === 'image' && (
        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 px-2 py-0.5">
          <button
            type="button"
            onClick={() => patchContent({ fit: content.fit === 'cover' ? 'contain' : 'cover' })}
            className="h-6 rounded-md px-1.5 text-[9px] font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            {content.fit === 'cover' ? 'Doldur (Cover)' : 'Sığdır (Contain)'}
          </button>
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]">
            Yükseklik
            <input
              type="number"
              min={60}
              max={600}
              step={10}
              value={Number(content.height) || 180}
              onChange={(e) => patchContent({ height: Math.max(60, Math.min(600, Number(e.target.value) || 180)) })}
              className="h-5 w-12 rounded bg-[var(--bg-secondary)] px-1 text-[9px] font-bold outline-none"
            />
          </label>
        </div>
      )}

      {block.type === 'svg_shape' && (
        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 px-2 py-0.5">
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]">
            Dolgu
            <input
              type="color"
              value={typeof content.fill === 'string' && content.fill.startsWith('#') ? content.fill : '#eef2ff'}
              onChange={(e) => patchContent({ fill: e.target.value })}
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]">
            Çizgi
            <input
              type="color"
              value={typeof content.stroke === 'string' && content.stroke.startsWith('#') ? content.stroke : '#4f46e5'}
              onChange={(e) => patchContent({ stroke: e.target.value })}
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]">
            Boyut
            <input
              type="number"
              min={24}
              max={320}
              step={8}
              value={Number(content.size) || 80}
              onChange={(e) => patchContent({ size: Math.max(24, Math.min(320, Number(e.target.value) || 80)) })}
              className="h-5 w-11 rounded bg-[var(--bg-secondary)] px-1 text-[9px] font-bold outline-none"
            />
          </label>
        </div>
      )}

      {(block.type === 'grid' || block.type === 'dual_column' || block.type === 'categorical_sorting') && (
        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 px-2 py-0.5">
          <span className="text-[9px] font-bold text-[var(--text-muted)]">Sütun:</span>
          {[1, 2, 3, 4].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => patchContent({ columns: c, cols: c })}
              className={`h-5 w-5 rounded text-[9px] font-black ${
                (Number(content.columns ?? content.cols) || 2) === c
                  ? 'bg-[var(--accent-color)] text-white'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {block.type === 'neuro_marker' && (
        <div className="flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 px-1.5 py-0.5">
          <span className="text-[9px] font-bold text-[var(--text-muted)]">Nokta:</span>
          <button
            type="button"
            onClick={() => patchContent({ dotCount: Math.max(3, (Number(content.dotCount) || 5) - 1) })}
            className="flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--surface-elevated)]"
          >
            <Minus size={10} />
          </button>
          <span className="text-[10px] font-black">{Number(content.dotCount) || 5}</span>
          <button
            type="button"
            onClick={() => patchContent({ dotCount: Math.min(9, (Number(content.dotCount) || 5) + 1) })}
            className="flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--surface-elevated)]"
          >
            <Plus size={10} />
          </button>
        </div>
      )}

      {/* Sıralama, Çoğalt, Sil, Stil Kopyala, Detay Panel */}
      <div className="ml-auto flex items-center gap-0.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 p-0.5">
        <button
          type="button"
          title="Yukarı taşı"
          onClick={() => applyBlockAction('move-up', ids)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
        >
          <ArrowUp size={12} />
        </button>
        <button
          type="button"
          title="Aşağı taşı"
          onClick={() => applyBlockAction('move-down', ids)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
        >
          <ArrowDown size={12} />
        </button>
        <button
          type="button"
          title="Çoğalt"
          onClick={() => applyBlockAction('duplicate', ids)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
        >
          <Copy size={12} />
        </button>
        {!isLegacyMirror && (
          <>
            <button
              type="button"
              title={block.hidden ? 'Göster' : 'Gizle'}
              onClick={() => applyBlockAction(block.hidden ? 'show' : 'hide', ids)}
              className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            >
              {block.hidden ? <EyeOff size={12} /> : <Eye size={12} />}
            </button>
            <button
              type="button"
              title={block.locked ? 'Kilidi aç' : 'Kilitle'}
              onClick={() => applyBlockAction(block.locked ? 'unlock' : 'lock', ids)}
              className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            >
              {block.locked ? <Lock size={12} /> : <LockOpen size={12} />}
            </button>
            <button
              type="button"
              title={copiedStyle ? 'Kopyalanan stili yapıştır' : 'Stili kopyala'}
              onClick={() => applyBlockAction(copiedStyle ? 'paste-style' : 'copy-style', ids)}
              className={`flex h-6 w-6 items-center justify-center rounded-md ${
                copiedStyle
                  ? 'text-[var(--accent-color)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
              }`}
            >
              <Paintbrush size={12} />
            </button>
            <button
              type="button"
              title="Stili sıfırla"
              onClick={() => applyBlockAction('reset-style', ids)}
              className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            >
              <RotateCcw size={12} />
            </button>
          </>
        )}
        <button
          type="button"
          title="Sil"
          onClick={() => applyBlockAction('delete', ids)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-rose-500 hover:bg-rose-500/10"
        >
          <Trash2 size={12} />
        </button>
        <span className="mx-0.5 h-4 w-px bg-[var(--border-color)]" />
        <button
          type="button"
          title="Sağ Detay Panelini Aç"
          onClick={() => {
            setEditorOpen(true);
            setEditorTab('content');
          }}
          className="flex h-6 items-center gap-1 rounded-md px-1.5 text-[9px] font-black text-[var(--accent-color)] hover:bg-[var(--accent-muted)]"
        >
          <PanelRightOpen size={12} /> Detay
        </button>
      </div>
    </div>
  );
};
