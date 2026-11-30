import React from 'react';
import type { SingleWorksheetData, WorksheetBlock, WorksheetData } from '../../types';
import { blockTypeIcon, blockTypeLabel, flattenBlocks } from '../../services/a4EditorService';
import { useA4EditorStore } from '../../store/useA4EditorStore';
import {
  ColorField,
  Field,
  MiniButton,
  NumberField,
  RangeField,
  Section,
  Segmented,
  TextField,
} from './controls';

/** Hazır sembol şekilleri — SVG yolu yerine tek tıkla seçilir. */
const SHAPE_PRESETS: Array<{ label: string; icon: string; paths: string[] }> = [
  { label: 'Onay', icon: 'fa-check', paths: ['M18 55 L42 80 L84 24'] },
  { label: 'Yıldız', icon: 'fa-star', paths: ['M50 8 L61 38 L93 38 L67 57 L77 88 L50 69 L23 88 L33 57 L7 38 L39 38 Z'] },
  {
    label: 'Kalp',
    icon: 'fa-heart',
    paths: ['M50 86 C8 56 8 24 30 19 C41 16 48 24 50 30 C52 24 59 16 70 19 C92 24 92 56 50 86 Z'],
  },
  { label: 'Ok', icon: 'fa-arrow-right', paths: ['M12 50 H80', 'M60 30 L82 50 L60 70'] },
  { label: 'Daire', icon: 'fa-circle', paths: ['M50 10 A40 40 0 1 1 49.9 10'] },
  { label: 'Üçgen', icon: 'fa-play', paths: ['M50 12 L90 86 H10 Z'] },
  { label: 'Artı', icon: 'fa-plus', paths: ['M50 14 V86', 'M14 50 H86'] },
];

const CELL_INPUT_CLASS =
  'w-full min-w-0 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-1.5 py-1 text-[10px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]';

const asRecord = (content: unknown): Record<string, unknown> =>
  content && typeof content === 'object' && !Array.isArray(content)
    ? (content as Record<string, unknown>)
    : { text: content ?? '' };

const asText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
};

const asStringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.map((item) => asText(item)) : [];

const asPairList = (value: unknown): Array<{ text: string }> =>
  Array.isArray(value)
    ? value.map((item) =>
        item && typeof item === 'object'
          ? { text: asText((item as Record<string, unknown>).text) }
          : { text: asText(item) }
      )
    : [];

/**
 * İçerik paneli — seçili bileşenin içeriğini türüne uygun formla düzenler.
 * Seçim yoksa sayfa başlığı ve yönergesini canlı düzenler.
 */
export const ContentPanel = ({
  selectedBlock,
  selectedCount,
  worksheetData,
}: {
  selectedBlock?: WorksheetBlock;
  selectedCount: number;
  worksheetData?: WorksheetData;
}) => {
  const updateBlockContent = useA4EditorStore((state) => state.updateBlockContent);
  const applyBlockAction = useA4EditorStore((state) => state.applyBlockAction);
  const updateBlockMeta = useA4EditorStore((state) => state.updateBlockMeta);
  const updatePageHeader = useA4EditorStore((state) => state.updatePageHeader);
  const setSelectedBlockId = useA4EditorStore((state) => state.setSelectedBlockId);
  const materializeBlocks = useA4EditorStore((state) => state.materializeBlocks);
  const attachLegacyLayers = useA4EditorStore((state) => state.attachLegacyLayers);

  const pages = React.useMemo<SingleWorksheetData[]>(() => {
    if (Array.isArray(worksheetData)) return worksheetData;
    // Tek sayfa nesnesi döndüren jeneratörler (bkz. a4EditorService.normalize).
    return worksheetData ? [worksheetData as unknown as SingleWorksheetData] : [];
  }, [worksheetData]);
  const [pageIndex, setPageIndex] = React.useState(0);
  // Sayfa sayısı azalırsa (yeni etkinlik / geri al) seçim geçerli aralığa çekilir.
  React.useEffect(() => {
    setPageIndex((current) => Math.min(current, Math.max(0, pages.length - 1)));
  }, [pages.length]);

  const activePageIndex = Math.min(pageIndex, Math.max(0, pages.length - 1));
  const activePage = pages[activePageIndex] ?? null;
  const pageTitle = typeof activePage?.title === 'string' ? activePage.title : '';
  const pageInstruction =
    typeof activePage?.instruction === 'string' ? activePage.instruction : '';
  const allEntries = React.useMemo(() => (worksheetData ? flattenBlocks(worksheetData) : []), [worksheetData]);

  if (!selectedBlock) {
    return (
      <div className="space-y-3 p-3">
        <Section
          title="Sayfa Başlığı & Yönerge"
          icon="fa-heading"
          description="Çalışma kağıdının başlığını ve öğrenci yönergesini anında güncelleyin. Her sayfa ayrı düzenlenir."
        >
          {pages.length > 1 && (
            <Field label="Düzenlenen Sayfa" hint={`${activePageIndex + 1} / ${pages.length}`}>
              <div className="flex flex-wrap gap-1">
                {pages.map((_page, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setPageIndex(index)}
                    aria-pressed={index === activePageIndex}
                    className={`h-6 min-w-6 rounded-md border px-1.5 text-[9px] font-black transition-colors ${
                      index === activePageIndex
                        ? 'border-[var(--accent-color)] bg-[var(--accent-muted)] text-[var(--accent-color)]'
                        : 'border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
            </Field>
          )}
          <Field label="Etkinlik Başlığı">
            <TextField
              value={pageTitle}
              placeholder="Örn: Hızlı Okuma & Anlama Çalışması"
              onChange={(title) => updatePageHeader({ title }, activePageIndex)}
            />
          </Field>
          <Field label="Öğrenci Yönergesi">
            <TextField
              multiline
              rows={3}
              value={pageInstruction}
              placeholder="Örn: Aşağıdaki metni dikkatlice okuyup soruları cevaplayınız."
              onChange={(instruction) => updatePageHeader({ instruction }, activePageIndex)}
            />
          </Field>
        </Section>

        {allEntries.length === 0 && (
          <Section
            title="Düzenlenebilir Katman"
            icon="fa-wand-magic-sparkles"
            description="Bu sayfada bileşen katmanı yok. Katmanlara ayırınca her öğe düzenlenebilir olur; özel şablon tasarımı korunur."
          >
            <MiniButton
              icon="fa-object-group"
              label="Bileşenleri Katmanlara Ayır"
              title="Sayfadaki öğeleri şablonu bozmadan düzenlenebilir katmanlara ayır"
              onClick={() => attachLegacyLayers()}
            />
            <MiniButton
              icon="fa-wand-magic-sparkles"
              label="Blok Katmanına Dönüştür"
              title="Sayfa içeriğini blok akışına çevir (şablon yerine blok düzeni kullanılır)"
              onClick={() => materializeBlocks()}
            />
            <p className="text-[9px] leading-relaxed text-[var(--text-muted)]">
              Katmanlara ayırdıktan sonra sayfadaki bileşene tıklayarak içeriğini, stilini ve
              düzenini anında değiştirebilirsiniz.
            </p>
          </Section>
        )}

        {allEntries.length > 0 && (
          <Section
            title="Bileşen Seç"
            icon="fa-layer-group"
            description="İçeriğini düzenlemek istediğiniz bileşene tıklayın:"
          >
            <div className="space-y-1.5 max-h-60 overflow-y-auto custom-scrollbar">
              {allEntries.map((entry) => (
                <button
                  key={entry.block.id || `${entry.pageIndex}-${entry.index}`}
                  type="button"
                  onClick={() => entry.block.id && setSelectedBlockId(entry.block.id)}
                  className="flex w-full items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-2 text-left hover:border-[var(--accent-color)] hover:bg-[var(--surface-elevated)]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-muted)] text-[10px] text-[var(--accent-color)]">
                    <i className={`fa-solid ${blockTypeIcon(entry.block.type)}`}></i>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10px] font-bold text-[var(--text-primary)]">
                      {blockTypeLabel(entry.block.type)}
                    </p>
                    <p className="truncate text-[8px] text-[var(--text-muted)]">
                      S{entry.pageIndex + 1} • {entry.block.id}
                    </p>
                  </div>
                  <i className="fa-solid fa-pen text-[9px] text-[var(--text-muted)]"></i>
                </button>
              ))}
            </div>
          </Section>
        )}
      </div>
    );
  }

  const content = asRecord(selectedBlock.content);
  const id = selectedBlock.id ?? '';
  const patch = (values: Record<string, unknown>) => updateBlockContent(id, values);

  const renderEditor = () => {
    switch (selectedBlock.type) {
      case 'header':
        return (
          <>
            <Field label="Başlık Metni">
              <TextField value={asText(content.text)} onChange={(text) => patch({ text })} />
            </Field>
            <Field label="Harf Biçimi">
              <Segmented<string>
                ariaLabel="Harf biçimi"
                value={content.uppercase === false ? 'off' : 'on'}
                options={[
                  { value: 'on', label: 'BÜYÜK' },
                  { value: 'off', label: 'Olduğu gibi' },
                ]}
                onChange={(value) => patch({ uppercase: value === 'on' })}
              />
            </Field>
            <Field label="Alt Çizgi">
              <Segmented<string>
                ariaLabel="Alt çizgi"
                value={content.underline === false ? 'off' : 'on'}
                options={[
                  { value: 'on', label: 'Var' },
                  { value: 'off', label: 'Yok' },
                ]}
                onChange={(value) => patch({ underline: value === 'on' })}
              />
            </Field>
          </>
        );

      case 'text':
        return (
          <Field label="Paragraf Metni" hint={`${asText(content.text).length} karakter`}>
            <TextField
              multiline
              rows={9}
              value={asText(content.text)}
              onChange={(text) => patch({ text })}
            />
          </Field>
        );

      case 'question': {
        const options = asStringList(content.options);
        return (
          <>
            <Field label="Soru Metni">
              <TextField multiline rows={3} value={asText(content.text)} onChange={(text) => patch({ text })} />
            </Field>
            <Field label="Seçenekler">
              <div className="space-y-1.5">
                {options.map((option, index) => (
                  <div key={index} className="flex items-center gap-1.5">
                    <span className="w-4 text-center text-[10px] font-black text-[var(--text-muted)]">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <input
                      type="text"
                      value={option}
                      onChange={(event) => {
                        const next = [...options];
                        next[index] = event.target.value;
                        patch({ options: next });
                      }}
                      className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                    />
                    <div className="flex shrink-0 gap-0.5">
                      <button
                        type="button"
                        title="Seçeneği yukarı taşı"
                        disabled={index === 0}
                        onClick={() => {
                          const next = [...options];
                          [next[index - 1], next[index]] = [next[index], next[index - 1]];
                          patch({ options: next });
                        }}
                        className="h-6 w-5 rounded-md border border-[var(--border-color)] text-[8px] text-[var(--text-muted)] hover:text-[var(--accent-color)] disabled:opacity-30"
                      >
                        <i className="fa-solid fa-chevron-up"></i>
                      </button>
                      <button
                        type="button"
                        title="Seçeneği aşağı taşı"
                        disabled={index === options.length - 1}
                        onClick={() => {
                          const next = [...options];
                          [next[index + 1], next[index]] = [next[index], next[index + 1]];
                          patch({ options: next });
                        }}
                        className="h-6 w-5 rounded-md border border-[var(--border-color)] text-[8px] text-[var(--text-muted)] hover:text-[var(--accent-color)] disabled:opacity-30"
                      >
                        <i className="fa-solid fa-chevron-down"></i>
                      </button>
                      <button
                        type="button"
                        title="Seçeneği sil"
                        onClick={() => patch({ options: options.filter((_, i) => i !== index) })}
                        className="h-6 w-5 rounded-md border border-[var(--border-color)] text-[9px] text-[var(--text-muted)] hover:text-red-500"
                      >
                        <i className="fa-solid fa-minus"></i>
                      </button>
                    </div>
                  </div>
                ))}
                <MiniButton
                  icon="fa-plus"
                  label="Seçenek Ekle"
                  title="Yeni seçenek ekle"
                  onClick={() => patch({ options: [...options, `Seçenek ${options.length + 1}`] })}
                />
              </div>
            </Field>
            <Field label="Doğru Cevap" hint="harf veya metin">
              <TextField value={asText(content.answer)} onChange={(answer) => patch({ answer })} />
            </Field>
            <Field label="Cevabı İşaretle">
              <div className="flex flex-wrap gap-1">
                {options.map((_option, index) => {
                  const letter = String.fromCharCode(65 + index);
                  const active = asText(content.answer) === letter;
                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => patch({ answer: letter })}
                      aria-pressed={active}
                      className={`h-6 w-6 rounded-md border text-[9px] font-black ${
                        active
                          ? 'border-[var(--accent-color)] bg-[var(--accent-muted)] text-[var(--accent-color)]'
                          : 'border-[var(--border-color)] text-[var(--text-muted)]'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field label="Seçenek Düzeni">
              <Segmented<string>
                ariaLabel="Seçenek düzeni"
                value={Number(content.optionColumns) === 1 ? '1' : '2'}
                options={[
                  { value: '2', label: 'İki Sütun' },
                  { value: '1', label: 'Tek Sütun' },
                ]}
                onChange={(value) => patch({ optionColumns: Number(value) })}
              />
            </Field>
          </>
        );
      }

      case 'grid': {
        const cells = asStringList(content.cells).length
          ? asStringList(content.cells)
          : asStringList(content.items).length
            ? asStringList(content.items)
            : asStringList(content.data);
        const commitCells = (next: string[]) =>
          patch({ cells: next, items: undefined, data: undefined });
        return (
          <>
            <Field label="Sütun Sayısı" hint="1-8">
              <NumberField
                value={Number(content.cols ?? content.columns ?? 4)}
                min={1}
                max={8}
                onChange={(value) => patch({ cols: Math.min(8, Math.max(1, value ?? 4)) })}
              />
            </Field>
            <Field label="Hücreler" hint={`${cells.length} hücre • tek tek düzenlenir`}>
              <div className="space-y-1">
                {cells.length === 0 && (
                  <p className="rounded-lg border border-dashed border-[var(--border-color)] px-2 py-2 text-[9px] text-[var(--text-muted)]">
                    Henüz hücre yok. Aşağıdaki düğmeyle ekleyin.
                  </p>
                )}
                {cells.map((cell, index) => (
                  <div key={index} className="flex items-center gap-1">
                    <span className="w-5 shrink-0 text-center text-[9px] font-black text-[var(--text-muted)]">
                      {index + 1}
                    </span>
                    <input
                      type="text"
                      value={cell}
                      aria-label={`${index + 1}. hücre`}
                      onChange={(event) => {
                        const next = [...cells];
                        next[index] = event.target.value;
                        commitCells(next);
                      }}
                      className={CELL_INPUT_CLASS}
                    />
                    <button
                      type="button"
                      title="Hücreyi sil"
                      onClick={() => commitCells(cells.filter((_, i) => i !== index))}
                      className="h-6 w-6 shrink-0 rounded-md border border-[var(--border-color)] text-[9px] text-[var(--text-muted)] hover:text-red-500"
                    >
                      <i className="fa-solid fa-minus"></i>
                    </button>
                  </div>
                ))}
                <MiniButton
                  icon="fa-plus"
                  label="Hücre Ekle"
                  title="Yeni hücre ekle"
                  onClick={() => commitCells([...cells, `${cells.length + 1}`])}
                />
              </div>
            </Field>
            <Field label="Hücre Biçimi">
              <Segmented<string>
                ariaLabel="Hücre biçimi"
                value={
                  content.cellShape === 'circle'
                    ? 'circle'
                    : content.cellShape === 'soft'
                      ? 'soft'
                      : 'square'
                }
                options={[
                  { value: 'square', label: 'Kare' },
                  { value: 'soft', label: 'Yuvarlak' },
                  { value: 'circle', label: 'Daire' },
                ]}
                onChange={(cellShape) => patch({ cellShape })}
              />
            </Field>
            <RangeField
              label="Hücre Aralığı"
              value={Number(content.gap) > 0 ? Number(content.gap) : 6}
              min={0}
              max={24}
              onChange={(gap) => patch({ gap })}
            />
            <ColorField
              label="Hücre Arka Planı"
              value={asText(content.cellBackground) || undefined}
              fallback="#ffffff"
              onChange={(cellBackground) => patch({ cellBackground })}
            />
            <ColorField
              label="Çerçeve Rengi"
              value={asText(content.borderColor) || undefined}
              onChange={(borderColor) => patch({ borderColor })}
            />
          </>
        );
      }

      case 'table': {
        const headers = asStringList(content.headers).length
          ? asStringList(content.headers)
          : asStringList(content.columns);
        const rawRows: unknown[] = Array.isArray(content.rows) ? content.rows : [];
        const rows = rawRows.map((row) =>
          Array.isArray(row) ? row.map((cell) => asText(cell)) : [asText(row)]
        );
        const colCount = Math.max(headers.length, ...rows.map((row) => row.length), 1);
        const safeHeaders = Array.from(
          { length: colCount },
          (_, index) => headers[index] ?? `Sütun ${index + 1}`
        );
        const safeRows = rows.map((row) =>
          Array.from({ length: colCount }, (_, index) => row[index] ?? '')
        );
        const commitTable = (nextHeaders: string[], nextRows: string[][]) =>
          patch({
            headers: nextHeaders,
            rows: nextRows,
            columns: undefined,
            data: undefined,
            items: undefined,
          });
        const columnTemplate = `repeat(${colCount}, minmax(0, 1fr))`;
        return (
          <>
            <Field label="Başlıklar" hint={`${colCount} sütun`}>
              <div className="space-y-1">
                <div className="grid gap-1" style={{ gridTemplateColumns: columnTemplate }}>
                  {safeHeaders.map((header, index) => (
                    <input
                      key={index}
                      type="text"
                      value={header}
                      aria-label={`${index + 1}. sütun başlığı`}
                      onChange={(event) => {
                        const next = [...safeHeaders];
                        next[index] = event.target.value;
                        commitTable(next, safeRows);
                      }}
                      className={CELL_INPUT_CLASS}
                    />
                  ))}
                </div>
                {colCount > 1 && (
                  <div className="grid gap-1" style={{ gridTemplateColumns: columnTemplate }}>
                    {safeHeaders.map((_header, index) => (
                      <button
                        key={index}
                        type="button"
                        title={`${index + 1}. sütunu sil`}
                        onClick={() =>
                          commitTable(
                            safeHeaders.filter((__, i) => i !== index),
                            safeRows.map((row) => row.filter((__, i) => i !== index))
                          )
                        }
                        className="rounded-md border border-[var(--border-color)] py-0.5 text-[8px] text-[var(--text-muted)] hover:text-red-500"
                      >
                        <i className="fa-solid fa-delete-left"></i> sütun
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Field>
            <Field label="Hücreler" hint="her hücre tek tek düzenlenir">
              <div className="space-y-1">
                {safeRows.length === 0 && (
                  <p className="rounded-lg border border-dashed border-[var(--border-color)] px-2 py-2 text-[9px] text-[var(--text-muted)]">
                    Henüz veri satırı yok.
                  </p>
                )}
                {safeRows.map((row, rowIndex) => (
                  <div key={rowIndex} className="flex items-start gap-1">
                    <div
                      className="grid flex-1 gap-1"
                      style={{ gridTemplateColumns: columnTemplate }}
                    >
                      {row.map((cell, cellIndex) => (
                        <input
                          key={cellIndex}
                          type="text"
                          value={cell}
                          aria-label={`${rowIndex + 1}. satır ${cellIndex + 1}. hücre`}
                          onChange={(event) => {
                            const next = safeRows.map((item) => [...item]);
                            next[rowIndex][cellIndex] = event.target.value;
                            commitTable(safeHeaders, next);
                          }}
                          className={CELL_INPUT_CLASS}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      title="Satırı sil"
                      onClick={() =>
                        commitTable(
                          safeHeaders,
                          safeRows.filter((__, i) => i !== rowIndex)
                        )
                      }
                      className="h-6 w-6 shrink-0 rounded-md border border-[var(--border-color)] text-[9px] text-[var(--text-muted)] hover:text-red-500"
                    >
                      <i className="fa-solid fa-minus"></i>
                    </button>
                  </div>
                ))}
                <div className="flex flex-wrap gap-1">
                  <MiniButton
                    icon="fa-plus"
                    label="Satır"
                    title="Yeni satır ekle"
                    onClick={() =>
                      commitTable(safeHeaders, [
                        ...safeRows,
                        Array.from({ length: colCount }, () => ''),
                      ])
                    }
                  />
                  <MiniButton
                    icon="fa-table-columns"
                    label="Sütun"
                    title="Yeni sütun ekle"
                    onClick={() =>
                      commitTable(
                        [...safeHeaders, `Sütun ${colCount + 1}`],
                        safeRows.map((row) => [...row, ''])
                      )
                    }
                  />
                </div>
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Zebra">
                <Segmented<string>
                  ariaLabel="Zebra satırlar"
                  value={content.zebra === true ? 'on' : 'off'}
                  options={[
                    { value: 'on', label: 'Var' },
                    { value: 'off', label: 'Yok' },
                  ]}
                  onChange={(value) => patch({ zebra: value === 'on' })}
                />
              </Field>
              <Field label="Başlık Dolgusu">
                <Segmented<string>
                  ariaLabel="Başlık dolgusu"
                  value={content.headerFill === false ? 'off' : 'on'}
                  options={[
                    { value: 'on', label: 'Var' },
                    { value: 'off', label: 'Yok' },
                  ]}
                  onChange={(value) => patch({ headerFill: value === 'on' })}
                />
              </Field>
            </div>
            <Field label="Hizalama">
              <Segmented<string>
                ariaLabel="Tablo hücre hizalaması"
                value={content.align === 'left' || content.align === 'right' ? content.align : 'center'}
                options={[
                  { value: 'left', icon: 'fa-align-left', title: 'Sola' },
                  { value: 'center', icon: 'fa-align-center', title: 'Ortaya' },
                  { value: 'right', icon: 'fa-align-right', title: 'Sağa' },
                ]}
                onChange={(align) => patch({ align })}
              />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Punto" hint="px">
                <NumberField
                  value={Number(content.fontSize) > 0 ? Number(content.fontSize) : undefined}
                  min={6}
                  max={24}
                  placeholder="devralınan"
                  onChange={(fontSize) => patch({ fontSize })}
                />
              </Field>
              <Field label="Dolgu" hint="px">
                <NumberField
                  value={Number(content.cellPadding) >= 0 ? Number(content.cellPadding) : undefined}
                  min={0}
                  max={24}
                  placeholder="oto"
                  onChange={(cellPadding) => patch({ cellPadding })}
                />
              </Field>
              <Field label="Kenarlık" hint="px">
                <NumberField
                  value={Number(content.borderWidth) >= 0 ? Number(content.borderWidth) : undefined}
                  min={0}
                  max={8}
                  placeholder="2"
                  onChange={(borderWidth) => patch({ borderWidth })}
                />
              </Field>
            </div>
            <ColorField
              label="Başlık Dolgusu"
              value={asText(content.headerColor) || undefined}
              fallback="#f4f4f5"
              onChange={(headerColor) => patch({ headerColor })}
            />
            <ColorField
              label="Zebra Rengi"
              value={asText(content.zebraColor) || undefined}
              fallback="#fafafa"
              onChange={(zebraColor) => patch({ zebraColor })}
            />
            <ColorField
              label="Kenarlık Rengi"
              value={asText(content.borderColor) || undefined}
              onChange={(borderColor) => patch({ borderColor })}
            />
            <Field label="Tablo Altı Notu">
              <TextField
                value={asText(content.caption)}
                placeholder="Örn. Her satırı dikkatlice okuyunuz."
                onChange={(caption) => patch({ caption })}
              />
            </Field>
          </>
        );
      }

      case 'cloze_test':
        return (
          <Field label="Metin" hint="boşluklar [cevap] biçiminde">
            <TextField multiline rows={8} value={asText(content.text)} onChange={(text) => patch({ text })} />
          </Field>
        );

      case 'logic_card':
        return (
          <>
            <Field label="Kart Metni">
              <TextField value={asText(content.text)} onChange={(text) => patch({ text })} />
            </Field>
            <Field label="Detay">
              <TextField
                multiline
                rows={3}
                value={asText(content.detail)}
                onChange={(detail) => patch({ detail })}
              />
            </Field>
            <Field label="Seçenekler" hint="virgülle ayır">
              <TextField
                value={asStringList(content.options).join(', ')}
                onChange={(value) =>
                  patch({
                    options: value
                      .split(',')
                      .map((item) => item.trim())
                      .filter(Boolean),
                  })
                }
              />
            </Field>
          </>
        );

      case 'visual_clue_card':
        return (
          <>
            <Field label="Başlık">
              <TextField value={asText(content.title)} onChange={(title) => patch({ title })} />
            </Field>
            <Field label="İpucu Metni">
              <TextField
                multiline
                rows={3}
                value={asText(content.clue) || asText(content.description)}
                onChange={(clue) => patch({ clue })}
              />
            </Field>
            <Field label="İkon" hint="fa-* sınıfı">
              <TextField value={asText(content.icon)} onChange={(icon) => patch({ icon })} />
            </Field>
          </>
        );

      case 'footer_validation':
        return (
          <>
            <Field label="Şerit Başlığı">
              <TextField
                value={asText(content.title)}
                placeholder="KONTROL VE DOĞRULAMA"
                onChange={(title) => patch({ title })}
              />
            </Field>
            <Field label="Yönerge Metni">
              <TextField multiline rows={3} value={asText(content.text)} onChange={(text) => patch({ text })} />
            </Field>
            <Field label="Hedef Değer">
              <TextField
                value={asText(content.targetValue)}
                onChange={(targetValue) => patch({ targetValue })}
              />
            </Field>
            <Field label="Onay Seçenekleri" hint="virgülle ayır">
              <TextField
                value={asStringList(content.options).join(', ')}
                placeholder="Tamamlandı, Tekrar bakılacak"
                onChange={(value) =>
                  patch({
                    options: value
                      .split(',')
                      .map((item) => item.trim())
                      .filter(Boolean),
                  })
                }
              />
            </Field>
          </>
        );

      case 'match_columns': {
        const left = asPairList(content.leftColumn ?? content.left);
        const right = asPairList(content.rightColumn ?? content.right);
        const toCsv = (items: Array<{ text: string }>) => items.map((item) => item.text).join(', ');
        const fromCsv = (value: string) =>
          value
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
            .map((text) => ({ text }));
        return (
          <>
            <Field label="Sol Kolon" hint="virgülle ayır">
              <TextField
                value={toCsv(left)}
                onChange={(value) => patch({ leftColumn: fromCsv(value), left: undefined })}
              />
            </Field>
            <Field label="Sağ Kolon" hint="virgülle ayır">
              <TextField
                value={toCsv(right)}
                onChange={(value) => patch({ rightColumn: fromCsv(value), right: undefined })}
              />
            </Field>
          </>
        );
      }

      case 'categorical_sorting': {
        const categories = asStringList(content.categories);
        const rawItems = Array.isArray(content.items) ? content.items : [];
        // Öğenin ait olduğu kategori korunur; düzenleme cevap verisini silmez.
        const items = rawItems.map((item) => {
          const record =
            item && typeof item === 'object' ? (item as Record<string, unknown>) : null;
          return {
            label: asText(record ? (record.label ?? record.text) : item),
            category: asText(record ? record.category : ''),
          };
        });
        const commitItems = (next: Array<{ label: string; category: string }>) =>
          patch({ items: next.map((item) => ({ ...item })) });
        return (
          <>
            <Field label="Kategoriler" hint="virgülle ayır">
              <TextField
                value={categories.join(', ')}
                onChange={(value) =>
                  patch({
                    categories: value
                      .split(',')
                      .map((item) => item.trim())
                      .filter(Boolean),
                  })
                }
              />
            </Field>
            <Field label="Öğeler" hint="her öğe kendi grubuna atanır">
              <div className="space-y-1">
                {items.length === 0 && (
                  <p className="rounded-lg border border-dashed border-[var(--border-color)] px-2 py-2 text-[9px] text-[var(--text-muted)]">
                    Henüz öğe yok. Aşağıdaki düğmeyle ekleyin.
                  </p>
                )}
                {items.map((item, index) => (
                  <div key={index} className="flex items-center gap-1">
                    <input
                      type="text"
                      value={item.label}
                      aria-label={`${index + 1}. öğe`}
                      onChange={(event) => {
                        const next = items.map((entry) => ({ ...entry }));
                        next[index].label = event.target.value;
                        commitItems(next);
                      }}
                      className={CELL_INPUT_CLASS}
                    />
                    <select
                      value={item.category}
                      aria-label={`${index + 1}. öğe kategorisi`}
                      onChange={(event) => {
                        const next = items.map((entry) => ({ ...entry }));
                        next[index].category = event.target.value;
                        commitItems(next);
                      }}
                      className="w-24 shrink-0 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-1 py-1 text-[9px] font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                    >
                      <option value="">Havuz</option>
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      title="Öğeyi sil"
                      onClick={() => commitItems(items.filter((__, i) => i !== index))}
                      className="h-6 w-6 shrink-0 rounded-md border border-[var(--border-color)] text-[9px] text-[var(--text-muted)] hover:text-red-500"
                    >
                      <i className="fa-solid fa-minus"></i>
                    </button>
                  </div>
                ))}
                <MiniButton
                  icon="fa-plus"
                  label="Öğe Ekle"
                  title="Yeni öğe ekle"
                  onClick={() =>
                    commitItems([...items, { label: `Öğe ${items.length + 1}`, category: '' }])
                  }
                />
              </div>
            </Field>
          </>
        );
      }

      case 'dual_column': {
        const sideObject = (key: 'left' | 'right'): Record<string, unknown> => {
          const raw = content[key];
          return raw && typeof raw === 'object' && !Array.isArray(raw)
            ? (raw as Record<string, unknown>)
            : {};
        };
        const itemText = (item: unknown) =>
          asText(item && typeof item === 'object' ? (item as Record<string, unknown>).text : item);
        const itemsToLines = (value: unknown): string =>
          (Array.isArray(value) ? value : []).map(itemText).join('\n');
        const linesToItems = (value: string): string[] =>
          value
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean);
        const gridToLines = (value: unknown): string =>
          (Array.isArray(value) ? value : [])
            .map((row) =>
              (Array.isArray(row) ? row : [row]).map((cell) => asText(cell)).join(', ')
            )
            .join('\n');
        const linesToGrid = (value: string): string[][] =>
          value
            .split('\n')
            .map((line) => line.split(',').map((cell) => cell.trim()))
            .filter((row) => row.some(Boolean));

        const renderSide = (key: 'left' | 'right', heading: string) => {
          const side = sideObject(key);
          const isGrid = Array.isArray(side.grid);
          const write = (values: Record<string, unknown>) =>
            patch({ [key]: { ...sideObject(key), ...values } });
          return (
            <div className="space-y-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-2">
              <p className="text-[9px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                {heading}
              </p>
              <Field label="Başlık">
                <TextField
                  value={asText(side.title)}
                  placeholder={heading}
                  onChange={(title) => write({ title })}
                />
              </Field>
              <Field label="İçerik Tipi" hint="tip değişince içerik dönüştürülür">
                <Segmented<string>
                  ariaLabel={`${heading} içerik tipi`}
                  value={isGrid ? 'grid' : 'list'}
                  options={[
                    { value: 'list', label: 'Liste' },
                    { value: 'grid', label: 'Izgara' },
                  ]}
                  onChange={(next) => {
                    if (next === 'grid') {
                      const items = Array.isArray(side.items) ? side.items : [];
                      write({
                        grid: (items.length > 0 ? items : ['', '', '', '']).map((item) => [itemText(item)]),
                        items: undefined,
                      });
                      return;
                    }
                    const grid = Array.isArray(side.grid) ? side.grid : [];
                    write({
                      items: grid.map((row) =>
                        (Array.isArray(row) ? row : [row]).map((cell) => asText(cell)).join(' / ')
                      ),
                      grid: undefined,
                    });
                  }}
                />
              </Field>
              {isGrid ? (
                <Field label="Izgara Satırları" hint="her satır bir satır • hücreler virgülle">
                  <TextField
                    multiline
                    rows={6}
                    mono
                    value={gridToLines(side.grid)}
                    onChange={(value) => write({ grid: linesToGrid(value) })}
                  />
                </Field>
              ) : (
                <Field label="Öğeler" hint="her satır bir öğe">
                  <TextField
                    multiline
                    rows={6}
                    value={itemsToLines(side.items)}
                    onChange={(value) => write({ items: linesToItems(value) })}
                  />
                </Field>
              )}
            </div>
          );
        };

        return (
          <>
            {renderSide('left', 'Sol Kolon')}
            {renderSide('right', 'Sağ Kolon')}
            <div className="grid grid-cols-2 gap-2">
              <Field label="Izgara Sütunu" hint="1-10">
                <NumberField
                  value={Number(content.columns) > 0 ? Number(content.columns) : 4}
                  min={1}
                  max={10}
                  onChange={(columns) => patch({ columns })}
                />
              </Field>
              <Field label="Ara Boşluk" hint="px">
                <NumberField
                  value={Number(content.gap) >= 0 ? Number(content.gap) : 8}
                  min={0}
                  max={32}
                  onChange={(gap) => patch({ gap })}
                />
              </Field>
            </div>
            <Field label="Numaralandırma">
              <Segmented<string>
                ariaLabel="Numaralandırma"
                value={
                  content.numbering === 'letter'
                    ? 'letter'
                    : content.numbering === 'none'
                      ? 'none'
                      : 'number'
                }
                options={[
                  { value: 'number', label: '1 2 3' },
                  { value: 'letter', label: 'A B C' },
                  { value: 'none', label: 'Yok' },
                ]}
                onChange={(numbering) => patch({ numbering })}
              />
            </Field>
            <Field label="Kolon Ayırıcı">
              <Segmented<string>
                ariaLabel="Kolon ayırıcı"
                value={
                  content.divider === 'none'
                    ? 'none'
                    : content.divider === 'solid'
                      ? 'solid'
                      : 'dashed'
                }
                options={[
                  { value: 'dashed', label: 'Kesikli' },
                  { value: 'solid', label: 'Düz' },
                  { value: 'none', label: 'Yok' },
                ]}
                onChange={(divider) => patch({ divider })}
              />
            </Field>
            <Field label="Hizalama">
              <Segmented<string>
                ariaLabel="Kolon hizalaması"
                value={
                  content.align === 'center' || content.align === 'right' ? content.align : 'left'
                }
                options={[
                  { value: 'left', icon: 'fa-align-left', title: 'Sola' },
                  { value: 'center', icon: 'fa-align-center', title: 'Ortaya' },
                  { value: 'right', icon: 'fa-align-right', title: 'Sağa' },
                ]}
                onChange={(align) => patch({ align })}
              />
            </Field>
          </>
        );
      }

      case 'neuro_marker':
        return (
          <>
            <Field label="Nöro Teknik" hint="göz hareketi egzersizi">
              <Segmented<string>
                ariaLabel="Nöro teknik"
                value={
                  content.neuroType === 'saccadic'
                    ? 'saccadic'
                    : content.neuroType === 'focus'
                      ? 'focus'
                      : 'tracking'
                }
                options={[
                  { value: 'tracking', label: 'Takip' },
                  { value: 'saccadic', label: 'Sıçrama' },
                  { value: 'focus', label: 'Odak' },
                ]}
                onChange={(neuroType) => patch({ neuroType })}
              />
            </Field>
            <Field label="Konum">
              <Segmented<string>
                ariaLabel="Nöro işaret konumu"
                value={
                  content.position === 'center' || content.position === 'right'
                    ? content.position
                    : 'left'
                }
                options={[
                  { value: 'left', icon: 'fa-align-left', title: 'Sola' },
                  { value: 'center', icon: 'fa-align-center', title: 'Ortaya' },
                  { value: 'right', icon: 'fa-align-right', title: 'Sağa' },
                ]}
                onChange={(position) => patch({ position })}
              />
            </Field>
            <RangeField
              label="Nokta Sayısı"
              value={Number(content.dotCount) > 0 ? Number(content.dotCount) : 5}
              min={3}
              max={9}
              onChange={(dotCount) => patch({ dotCount })}
            />
            <Field label="Etiket" hint="öğrenciye kısa yönerge">
              <TextField
                value={asText(content.label)}
                placeholder="Örn. Gözlerinle noktaları takip et"
                onChange={(label) => patch({ label })}
              />
            </Field>
          </>
        );

      case 'image':
        return (
          <>
            <Field label="Görsel Kaynağı" hint="https adresi veya base64/SVG">
              <TextField
                value={asText(content.src) || asText(content.base64)}
                placeholder="https://… veya data:image/…"
                onChange={(value) => patch({ src: value, base64: undefined })}
              />
            </Field>
            <Field label="Görsel İpucu Metni" hint="kaynak yoksa görsel üretilir">
              <TextField
                multiline
                rows={3}
                value={asText(content.prompt)}
                onChange={(prompt) => patch({ prompt })}
              />
            </Field>
            <Field label="Alternatif Metin" hint="erişilebilirlik / baskı">
              <TextField
                value={asText(content.alt)}
                placeholder="Görseli betimleyen kısa cümle"
                onChange={(alt) => patch({ alt })}
              />
            </Field>
            <Field label="Alt Yazı">
              <TextField
                value={asText(content.caption)}
                placeholder="Örn. Şekil 1: Hücre yapısı"
                onChange={(caption) => patch({ caption })}
              />
            </Field>
            <Field label="Sığdırma">
              <Segmented<string>
                ariaLabel="Görsel sığdırma"
                value={content.fit === 'contain' ? 'contain' : 'cover'}
                options={[
                  { value: 'cover', label: 'Doldur' },
                  { value: 'contain', label: 'Tamamını Göster' },
                ]}
                onChange={(fit) => patch({ fit })}
              />
            </Field>
            <Field label="Hizalama">
              <Segmented<string>
                ariaLabel="Görsel hizalaması"
                value={
                  content.align === 'left' || content.align === 'right' ? content.align : 'center'
                }
                options={[
                  { value: 'left', icon: 'fa-align-left', title: 'Sola' },
                  { value: 'center', icon: 'fa-align-center', title: 'Ortaya' },
                  { value: 'right', icon: 'fa-align-right', title: 'Sağa' },
                ]}
                onChange={(align) => patch({ align })}
              />
            </Field>
            <RangeField
              label="Yükseklik"
              value={Number(content.height) > 0 ? Number(content.height) : 192}
              min={80}
              max={480}
              step={8}
              onChange={(height) => patch({ height })}
            />
            <div className="grid grid-cols-2 gap-2">
              <Field label="Köşe" hint="px">
                <NumberField
                  value={Number(content.radius) >= 0 ? Number(content.radius) : 32}
                  min={0}
                  max={64}
                  onChange={(radius) => patch({ radius })}
                />
              </Field>
              <Field label="Kenarlık" hint="px">
                <NumberField
                  value={Number(content.borderWidth) >= 0 ? Number(content.borderWidth) : 4}
                  min={0}
                  max={16}
                  onChange={(borderWidth) => patch({ borderWidth })}
                />
              </Field>
            </div>
            <Field label="Genişlik">
              <Segmented<string>
                ariaLabel="Görsel genişliği"
                value={content.wide === false ? 'narrow' : 'full'}
                options={[
                  { value: 'full', label: 'Tam Genişlik' },
                  { value: 'narrow', label: 'Daralt' },
                ]}
                onChange={(value) => patch({ wide: value === 'full' })}
              />
            </Field>
            <ColorField
              label="Kenarlık Rengi"
              value={asText(content.borderColor) || undefined}
              fallback="#ffffff"
              onChange={(borderColor) => patch({ borderColor })}
            />
          </>
        );

      case 'svg_shape':
        return (
          <>
            <Field label="Hazır Şekiller" hint="tek tıkla uygula">
              <div className="grid grid-cols-4 gap-1">
                {SHAPE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    title={preset.label}
                    onClick={() => patch({ paths: preset.paths })}
                    className="flex flex-col items-center gap-0.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-paper)] px-1 py-1.5 text-[8px] font-black text-[var(--text-secondary)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
                  >
                    <i className={`fa-solid ${preset.icon} text-[11px]`}></i>
                    {preset.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="SVG Yolu (d)" hint="her satır bir yol">
              <TextField
                multiline
                rows={4}
                mono
                value={asStringList(content.paths).join('\n')}
                onChange={(value) =>
                  patch({ paths: value.split('\n').map((line) => line.trim()).filter(Boolean) })
                }
              />
            </Field>
            <Field label="Dolgu">
              <Segmented<string>
                ariaLabel="Şekil dolgusu"
                value={content.fill === true || content.fill === 'solid' ? 'solid' : 'outline'}
                options={[
                  { value: 'outline', label: 'Çizgi' },
                  { value: 'solid', label: 'Dolu' },
                ]}
                onChange={(value) => patch({ fill: value === 'solid' })}
              />
            </Field>
            <RangeField
              label="Çizgi Kalınlığı"
              value={Number(content.strokeWidth) > 0 ? Number(content.strokeWidth) : 3}
              min={1}
              max={14}
              onChange={(strokeWidth) => patch({ strokeWidth })}
            />
            <RangeField
              label="Boyut"
              value={Number(content.size) > 0 ? Number(content.size) : 128}
              min={48}
              max={360}
              step={8}
              onChange={(size) => patch({ size })}
            />
            <ColorField
              label="Şekil Rengi"
              value={asText(content.color) || undefined}
              fallback="#111827"
              onChange={(color) => patch({ color })}
            />
            <Field label="Erişilebilir Ad">
              <TextField
                value={asText(content.alt)}
                placeholder="Örn. Onay işareti"
                onChange={(alt) => patch({ alt })}
              />
            </Field>
            <Field label="Çizim Alanı (viewBox)" hint="x y genişlik yükseklik">
              <TextField
                value={asText(content.viewBox)}
                placeholder="0 0 100 100"
                onChange={(viewBox) => patch({ viewBox })}
              />
            </Field>
            <ColorField
              label="Çerçeve Rengi"
              value={asText(content.frameColor) || undefined}
              fallback="#f4f4f5"
              onChange={(frameColor) => patch({ frameColor })}
            />
            <ColorField
              label="Çerçeve Arka Planı"
              value={asText(content.frameBackground) || undefined}
              fallback="#ffffff"
              onChange={(frameBackground) => patch({ frameBackground })}
            />
            <Field label="Çerçeve Köşesi" hint="px">
              <NumberField
                value={Number(content.radius) >= 0 ? Number(content.radius) : 16}
                min={0}
                max={64}
                onChange={(radius) => patch({ radius })}
              />
            </Field>
          </>
        );

      default:
        return <JsonEditor blockId={id} content={content} onApply={(next) => patch(next)} />;
    }
  };

  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/50 p-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-muted)] text-[10px] text-[var(--accent-color)]">
            <i className={`fa-solid ${blockTypeIcon(selectedBlock.type)}`}></i>
          </span>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-black text-[var(--text-primary)]">
              {blockTypeLabel(selectedBlock.type)}
            </p>
            <p className="text-[8px] uppercase tracking-widest text-[var(--text-muted)]">
              {selectedCount > 1 ? `${selectedCount} bileşen seçili • birincil` : 'içerik düzenleme'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <MiniButton icon="fa-clone" title="Bu bileşeni çoğalt" onClick={() => id && applyBlockAction('duplicate', [id])} />
          {!selectedBlock.legacySource && (
            <>
              <MiniButton
                icon={selectedBlock.hidden ? 'fa-eye' : 'fa-eye-slash'}
                title={selectedBlock.hidden ? 'Göster' : 'Gizle'}
                onClick={() => id && applyBlockAction(selectedBlock.hidden ? 'show' : 'hide', [id])}
              />
              <MiniButton
                icon={selectedBlock.locked ? 'fa-lock-open' : 'fa-lock'}
                title={selectedBlock.locked ? 'Kilidi aç' : 'Kilitle'}
                onClick={() => id && applyBlockAction(selectedBlock.locked ? 'unlock' : 'lock', [id])}
              />
            </>
          )}
          <MiniButton
            icon="fa-trash-can"
            title="Bileşeni sil"
            danger
            onClick={() => id && applyBlockAction('delete', [id])}
          />
        </div>
      </div>

      {selectedCount > 1 && (
        <p className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-glass)]/40 px-2 py-1.5 text-[9px] leading-relaxed text-[var(--text-muted)]">
          <i className="fa-solid fa-object-group mr-1"></i>
          İçerik formu birincil bileşeni düzenler. Stil sekmesindeki değişiklikler seçili tüm
          bileşenlere uygulanır.
        </p>
      )}

      {selectedBlock.legacySource && (
        <p className="rounded-lg border border-[var(--accent-color)] bg-[var(--accent-muted)] px-2 py-1.5 text-[9px] leading-relaxed text-[var(--text-secondary)]">
          <i className="fa-solid fa-link mr-1"></i>
          Bu bileşen özel şablondan geliyor. Yazılan her değişiklik şablona anında işlenir;
          Ctrl+Z ile tümüyle geri alınabilir.
        </p>
      )}

      <Section title="İçerik" icon="fa-pen-to-square">
        {renderEditor()}
      </Section>

      <Section
        title="Öğretmen Katmanı"
        icon="fa-user-shield"
        description="Cevap anahtarı ve inceleme notu yalnızca öğretmen nüshasında görünür."
      >
        <Field label="Cevap Anahtarı Metni" hint="öğrenciye gösterilmez">
          <TextField
            multiline
            rows={2}
            value={selectedBlock.answerText ?? ''}
            onChange={(answerText) => id && updateBlockMeta(id, { answerText })}
            placeholder="Örn. Doğru cevap: B — çünkü…"
          />
        </Field>
        <Field label="İnceleme Yorumu" hint="zümre / uzman notu">
          <TextField
            multiline
            rows={2}
            value={selectedBlock.reviewComment ?? ''}
            onChange={(reviewComment) =>
              id && updateBlockMeta(id, { reviewComment, reviewResolved: false })
            }
            placeholder="Örn. Bu yönerge 2. sınıf için sadeleştirilmeli."
          />
        </Field>
        {selectedBlock.reviewComment && (
          <MiniButton
            icon={selectedBlock.reviewResolved ? 'fa-rotate-left' : 'fa-check'}
            label={selectedBlock.reviewResolved ? 'Yeniden Aç' : 'Çözüldü İşaretle'}
            title="İnceleme yorumunun durumunu değiştir"
            onClick={() =>
              id && updateBlockMeta(id, { reviewResolved: !selectedBlock.reviewResolved })
            }
          />
        )}
      </Section>

      {selectedBlock.pedagogicalNote && (
        <Section title="Pedagojik Not" icon="fa-graduation-cap">
          <p className="text-[10px] leading-relaxed text-[var(--text-secondary)]">
            {selectedBlock.pedagogicalNote}
          </p>
        </Section>
      )}
    </div>
  );
};

/** Bilinmeyen/özel blok türleri için güvenli JSON düzenleyici. */
const JsonEditor = ({
  blockId,
  content,
  onApply,
}: {
  blockId: string;
  content: Record<string, unknown>;
  onApply: (content: Record<string, unknown>) => void;
}) => {
  const [draft, setDraft] = React.useState(() => JSON.stringify(content, null, 2));
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setDraft(JSON.stringify(content, null, 2));
    setError(null);
  }, [blockId]);

  return (
    <div className="space-y-2">
      <p className="text-[9px] leading-relaxed text-[var(--text-muted)]">
        Bu bileşen türü için özel form yok. İçerik JSON olarak düzenlenebilir; geçersiz JSON
        uygulanmaz.
      </p>
      <TextField multiline rows={10} mono value={draft} onChange={setDraft} />
      {error && <p className="text-[9px] font-bold text-red-500">{error}</p>}
      <MiniButton
        icon="fa-check"
        label="JSON Uygula"
        title="JSON içeriğini bileşene uygula"
        onClick={() => {
          try {
            const parsed: unknown = JSON.parse(draft);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
              setError('Kök nesne olmalı (dizi veya ilkel değer olamaz).');
              return;
            }
            setError(null);
            onApply(parsed as Record<string, unknown>);
          } catch (parseError) {
            setError(parseError instanceof Error ? parseError.message : 'Geçersiz JSON.');
          }
        }}
      />
    </div>
  );
};
