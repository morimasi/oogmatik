import type { SingleWorksheetData, WorksheetBlock, WorksheetData } from '../types';
import { cloneValue, createBlockId } from './a4EditorService';

/**
 * a4LegacyBridge — özel şablonlu (legacy) sayfalar ile A4 Tasarımcısı arasındaki köprü.
 *
 * Legacy sayfalar (kelime avı, labirent, kod okuma...) kendi React şablonlarıyla
 * çizilir; `layoutArchitecture` katmanı yoktur. Bu yüzden tasarımcıda düzenlenecek
 * bileşen bulunamıyor ve kullanıcı önce "dönüştür" adımını çalıştırmak zorunda
 * kalıyordu. Dönüşüm de şablonu görsel olarak değiştiriyordu.
 *
 * Buradaki çözüm bir **ayna katman**: sayfanın ham alanlarından (title, instruction,
 * items, questions, puzzles...) türetilen, her biri kaynağını bilen (`legacySource`)
 * düzenlenebilir bloklar. Katman `legacyMirror: true` ile işaretlenir; renderer bu
 * işareti görünce şablonu çizmeye devam eder. Panelde yapılan içerik/sıralama/silme
 * değişiklikleri `syncLegacyMirror` ile ham alanlara yazılır, böylece şablon anında
 * güncellenir ve tek bir mutasyon olarak geri alınabilir.
 */

export interface LegacyBlockSource {
  /** Ham alan adı: `title`, `instruction`, `items`, `questions`... */
  field: string;
  /** Liste alanlarında öğe sırası. Sayfa düzeyi alanlarda (title) yoktur. */
  index?: number;
}

type Content = Record<string, unknown>;

const LIST_FIELDS = [
  'items',
  'questions',
  'exercises',
  'puzzles',
  'problems',
  'operations',
  'steps',
  'wordProblems',
  'sentences',
  'words',
  'pairs',
  'cards',
  'numbers',
  'syllables',
  'letters',
  'rows',
  'grid',
  'cells',
] as const;

const TEXT_KEYS = [
  'text',
  'question',
  'sentence',
  'prompt',
  'word',
  'label',
  'title',
  'instruction',
] as const;

const isRecord = (value: unknown): value is Content =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const asText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
};

const contentOf = (block: WorksheetBlock): Content =>
  isRecord(block.content) ? block.content : { text: block.content ?? '' };

const pagesOf = (data: WorksheetData): SingleWorksheetData[] => {
  if (Array.isArray(data)) {
    return data.filter((page): page is SingleWorksheetData => !!page && typeof page === 'object');
  }
  if (data && typeof data === 'object') return [data as unknown as SingleWorksheetData];
  return [];
};

const restoreShape = (
  data: WorksheetData,
  pages: SingleWorksheetData[]
): WorksheetData =>
  Array.isArray(data) ? pages : ((pages[0] ?? null) as unknown as WorksheetData);

const firstString = (record: Content, keys: readonly string[]): string => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number') return String(value);
  }
  return '';
};

const firstArray = (record: Content, keys: readonly string[]): unknown[] | null => {
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value) && value.length > 0) return value;
  }
  return null;
};

/* -------------------------------------------------------------------------- */
/* 1. Ayna katman üretimi                                                     */
/* -------------------------------------------------------------------------- */

const legacyBlock = (
  pageKey: string,
  field: string,
  index: number | undefined,
  type: WorksheetBlock['type'],
  content: Content,
  style?: WorksheetBlock['style']
): WorksheetBlock => ({
  id: `legacy:${pageKey}:${field}${index === undefined ? '' : `:${index}`}`,
  type,
  content,
  legacySource: { field, index },
  ...(style ? { style } : {}),
});

const toPairList = (value: unknown[]): Array<{ text: string }> =>
  value.map((item) =>
    isRecord(item)
      ? { text: (firstString(item, TEXT_KEYS) || asText(item.value)).trim() }
      : { text: asText(item).trim() }
  );

const legacyItemBlock = (
  pageKey: string,
  field: string,
  index: number,
  item: unknown
): WorksheetBlock | null => {
  if (item === null || item === undefined) return null;

  if (typeof item === 'string' || typeof item === 'number') {
    const text = String(item).trim();
    return text ? legacyBlock(pageKey, field, index, 'text', { text }) : null;
  }

  if (Array.isArray(item)) {
    const cells = item.map(asText).filter((cell) => cell.trim().length > 0);
    return cells.length
      ? legacyBlock(pageKey, field, index, 'grid', { cols: Math.min(6, cells.length), cells })
      : null;
  }

  if (!isRecord(item)) return null;

  // Zaten bir blok ise içeriğini koruyup kaynağa bağla.
  if (typeof item.type === 'string' && 'content' in item) {
    return {
      ...(item as unknown as WorksheetBlock),
      id: `legacy:${pageKey}:${field}:${index}`,
      legacySource: { field, index },
    };
  }

  const options = firstArray(item, ['options', 'choices', 'alternatives']);
  const questionText = firstString(item, TEXT_KEYS);

  if (options && questionText) {
    return legacyBlock(pageKey, field, index, 'question', {
      text: questionText,
      options: options.map(asText).filter((option) => option.trim().length > 0),
      answer: asText(item.answer) || asText(item.correctAnswer),
    });
  }

  const headers = Array.isArray(item.headers) ? item.headers.map(asText) : [];
  const rows = Array.isArray(item.rows)
    ? item.rows.map((row) => (Array.isArray(row) ? row.map(asText) : [asText(row)]))
    : [];
  if (headers.length || rows.length) {
    return legacyBlock(pageKey, field, index, 'table', { headers, rows });
  }

  const cells = firstArray(item, ['cells', 'values']);
  if (cells) {
    return legacyBlock(pageKey, field, index, 'grid', {
      cols: typeof item.cols === 'number' && item.cols > 0 ? item.cols : Math.min(6, cells.length),
      cells: cells.map(asText),
    });
  }

  const left = firstArray(item, ['leftColumn', 'left', 'pairsLeft']);
  const right = firstArray(item, ['rightColumn', 'right', 'pairsRight']);
  if (left && right) {
    return legacyBlock(pageKey, field, index, 'match_columns', {
      leftColumn: toPairList(left),
      rightColumn: toPairList(right),
    });
  }

  if (questionText && /\[[^\]]+\]/.test(questionText)) {
    return legacyBlock(pageKey, field, index, 'cloze_test', { text: questionText });
  }

  if (questionText) return legacyBlock(pageKey, field, index, 'text', { text: questionText });

  const joined = Object.values(item)
    .map(asText)
    .filter((value) => value.trim().length > 0)
    .join(' • ');
  return joined ? legacyBlock(pageKey, field, index, 'text', { text: joined }) : null;
};

/** Legacy bir sayfanın ham içeriğinden kaynağını bilen ayna blokları üretir. */
export const legacyMirrorBlocks = (
  page: SingleWorksheetData,
  pageIndex = 0
): WorksheetBlock[] => {
  const pageKey = asText(page.id).trim() || `s${pageIndex}`;
  const blocks: WorksheetBlock[] = [];

  const title = asText(page.title).trim();
  if (title) {
    blocks.push(
      legacyBlock(pageKey, 'title', undefined, 'header', { text: title }, { textAlign: 'center' })
    );
  }

  const instruction = asText(page.instruction).trim();
  if (instruction) {
    blocks.push(
      legacyBlock(pageKey, 'instruction', undefined, 'text', { text: instruction }, {
        fontStyle: 'italic',
      })
    );
  }

  const record = page as unknown as Content;
  const seen = new Set<string>();

  LIST_FIELDS.forEach((field) => {
    const value = record[field];
    if (!Array.isArray(value) || value.length === 0) return;

    // Aynı içerik birden fazla alanda tutuluyorsa iki kez eşlenmez.
    let fingerprint: string;
    try {
      fingerprint = JSON.stringify(value);
    } catch {
      fingerprint = `${field}:${value.length}`;
    }
    if (seen.has(fingerprint)) return;
    seen.add(fingerprint);

    if (field === 'rows' && value.every((row) => Array.isArray(row))) {
      blocks.push(
        legacyBlock(pageKey, field, undefined, 'table', {
          headers: [],
          rows: value.map((row) => (row as unknown[]).map(asText)),
        })
      );
      return;
    }

    value.forEach((item, index) => {
      const block = legacyItemBlock(pageKey, field, index, item);
      if (block) blocks.push(block);
    });
  });

  return blocks;
};

/** Sayfanın ayna katmanı (legacy şablonu koruyan blok katmanı) var mı? */
export const hasLegacyMirror = (page: SingleWorksheetData): boolean =>
  page.layoutArchitecture?.legacyMirror === true;

/* -------------------------------------------------------------------------- */
/* 2. Tıklanan öğeyi bileşene eşleme                                          */
/* -------------------------------------------------------------------------- */

const normalizeText = (value: string): string =>
  value.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');

const matchTextsOf = (block: WorksheetBlock): string[] => {
  const content = contentOf(block);
  const values = [asText(content.text), asText(content.clue), asText(content.title)];
  if (Array.isArray(content.options)) values.push(...content.options.map(asText));
  if (Array.isArray(content.leftColumn)) {
    values.push(...content.leftColumn.map((item) => (isRecord(item) ? asText(item.text) : asText(item))));
  }
  return values.map(normalizeText).filter(Boolean);
};

/**
 * Sayfada tıklanan öğenin metnini en yakın bileşene eşler.
 * Tam eşleşme en güçlü sinyaldir; ardından içerme ve daha uzun (daha özgül) aday tercih edilir.
 */
export const matchLegacyBlock = (
  blocks: WorksheetBlock[],
  clickedText: string
): WorksheetBlock | null => {
  const target = normalizeText(clickedText);
  if (!target) return null;

  let bestBlock: WorksheetBlock | null = null;
  let bestScore = 0;
  let bestLength = 0;

  for (const block of blocks) {
    for (const text of matchTextsOf(block)) {
      let score = 0;
      if (text === target) score = 4;
      else if (target.startsWith(text) && text.length >= 3) score = 3;
      else if (text.startsWith(target) && target.length >= 3) score = 2;
      else if (text.includes(target) && target.length >= 4) score = 2;
      else if (target.includes(text) && text.length >= 6) score = 1;
      if (!score) continue;
      if (!bestBlock || score > bestScore || (score === bestScore && text.length > bestLength)) {
        bestBlock = block;
        bestScore = score;
        bestLength = text.length;
      }
    }
  }

  return bestBlock;
};

/** Sayfa referansını veri içindeki konumuna çözer (kimlik → başlık → tek sayfa). */
export const resolveLegacyPageIndex = (
  data: WorksheetData,
  pageRef: SingleWorksheetData | null
): number => {
  if (!pageRef) return -1;
  const pages = pagesOf(data);
  const byReference = pages.indexOf(pageRef);
  if (byReference >= 0) return byReference;

  const id = asText(pageRef.id).trim();
  if (id) {
    const byId = pages.findIndex((page) => asText(page.id).trim() === id);
    if (byId >= 0) return byId;
  }

  const title = asText(pageRef.title).trim();
  if (title) {
    const matches = pages
      .map((page, index) => ({ page, index }))
      .filter((entry) => asText(entry.page.title).trim() === title);
    if (matches.length === 1) return matches[0].index;
  }

  return pages.length === 1 ? 0 : -1;
};

export interface LegacyInspectorResult {
  data: WorksheetData;
  blockId: string | null;
  attached: boolean;
}

/**
 * Sayfadan tıklanan öğe için tasarımcıyı hazırlar:
 * ayna katman yoksa oluşturur (şablon aynen korunur), tıklanan metni bir bileşene
 * eşler ve o bileşenin kimliğini döndürür. Veri değişmediyse **aynı referans** döner.
 */
/**
 * Tıklanan metni bileşene eşler. Metin eşleşmezse (yalnızca sayı/ikon içeren
 * öğeler) tıklanan öğenin liste sırasına düşer; böylece her bileşen tıklanabilir kalır.
 */
const pickLegacyBlockId = (
  blocks: WorksheetBlock[],
  clickedText: string,
  ordinal?: number
): string | null => {
  const matched = matchLegacyBlock(blocks, clickedText);
  if (matched?.id) return matched.id;
  if (typeof ordinal === 'number' && ordinal >= 0) {
    const listed = blocks.filter(
      (block) => block.legacySource && block.legacySource.index !== undefined
    );
    const candidate = listed[ordinal];
    if (candidate?.id) return candidate.id;
  }
  return null;
};

export const prepareLegacyInspector = (
  data: WorksheetData,
  pageRef: SingleWorksheetData | null,
  clickedText: string,
  ordinal?: number
): LegacyInspectorResult => {
  const pages = pagesOf(data);
  if (!pages.length) return { data, blockId: null, attached: false };

  const pageIndex = resolveLegacyPageIndex(data, pageRef);
  if (pageIndex < 0) return { data, blockId: null, attached: false };

  const page = pages[pageIndex];
  const existing = Array.isArray(page.layoutArchitecture?.blocks)
    ? page.layoutArchitecture.blocks
    : [];
  if (existing.length) {
    return {
      data,
      blockId: pickLegacyBlockId(existing, clickedText, ordinal),
      attached: false,
    };
  }

  const blocks = legacyMirrorBlocks(page, pageIndex);
  if (!blocks.length) return { data, blockId: null, attached: false };

  const nextPages = pages.map((item, index) =>
    index === pageIndex
      ? {
          ...item,
          layoutArchitecture: {
            cols: item.layoutArchitecture?.cols ?? 1,
            gap: item.layoutArchitecture?.gap ?? 16,
            blocks,
            legacyMirror: true,
          },
        }
      : item
  );

  return {
    data: restoreShape(data, nextPages),
    blockId: pickLegacyBlockId(blocks, clickedText, ordinal),
    attached: true,
  };
};

/**
 * Blok katmanı olmayan her sayfa için şablonu KORUYAN ayna katman kurar.
 * Böylece katman/c içerik/stil araçları tüm etkinlik kategorilerinde, sayfanın
 * kendi tasarımı bozulmadan çalışır. Değişiklik yoksa aynı referans döner.
 */
export const attachLegacyMirrorLayers = (data: WorksheetData): WorksheetData => {
  const pages = pagesOf(data);
  if (!pages.length) return data;

  let changed = false;
  const nextPages = pages.map((page, index) => {
    if (Array.isArray(page.layoutArchitecture?.blocks) && page.layoutArchitecture.blocks.length) {
      return page;
    }
    if (Array.isArray(page.blocks) && page.blocks.length) return page;

    const blocks = legacyMirrorBlocks(page, index);
    if (!blocks.length) return page;

    changed = true;
    return {
      ...page,
      layoutArchitecture: {
        cols: page.layoutArchitecture?.cols ?? 1,
        gap: page.layoutArchitecture?.gap ?? 16,
        blocks,
        legacyMirror: true,
      },
    } as unknown as SingleWorksheetData;
  });

  return changed ? restoreShape(data, nextPages) : data;
};

/* -------------------------------------------------------------------------- */
/* 3. Panel düzenlemelerini ham alanlara yazma                                */
/* -------------------------------------------------------------------------- */

/** Paneldeki bileşen içeriğini ham öğeye (metin/nesne/dizi) işler. */
const writeLegacyItem = (item: unknown, block: WorksheetBlock): unknown => {
  const content = contentOf(block);
  const text = asText(content.text);
  const labels = Array.isArray(content.labels) ? content.labels.map(asText) : null;

  if (Array.isArray(item) && !item.some((cell) => Array.isArray(cell))) {
    const cells = Array.isArray(content.cells) ? content.cells.map(asText) : labels;
    if (!cells || cells.length !== item.length) return item;
    return JSON.stringify(item.map(asText)) === JSON.stringify(cells) ? item : cells;
  }

  if (Array.isArray(item)) {
    if (!Array.isArray(content.rows)) return item;
    const rows = content.rows.map((row) => (Array.isArray(row) ? row.map(asText) : [asText(row)]));
    return JSON.stringify(item) === JSON.stringify(rows) ? item : rows;
  }

  if (!isRecord(item)) {
    if (typeof item === 'string' && text && item !== text) return text;
    if (typeof item === 'number' && text && String(item) !== text) return text;
    return item;
  }

  const record: Content = { ...item };
  let changed = false;

  if (text) {
    const key = TEXT_KEYS.find((candidate) => typeof record[candidate] === 'string');
    if (key && record[key] !== text) {
      record[key] = text;
      changed = true;
    }
  }

  if (Array.isArray(content.options) && Array.isArray(record.options)) {
    const options = content.options.map(asText);
    if (JSON.stringify(record.options) !== JSON.stringify(options)) {
      record.options = options;
      changed = true;
    }
  }

  return changed ? record : item;
};

const writeArray = (
  draft: Content,
  field: string,
  value: unknown[]
): void => {
  draft[field] = value;
};

const readArray = (draft: Content, field: string): unknown[] | null =>
  Array.isArray(draft[field]) ? (draft[field] as unknown[]) : null;

/**
 * Ayna katmanı ham veriyle eşitler: silinen bileşenler ham alandan kaldırılır,
 * sıralama ham listeye yansıtılır, içerik düzenlemeleri asıl alanlara yazılır.
 * Hiçbir şey değişmediyse aynı referans döner (gereksiz render yok).
 */
export const syncLegacyMirror = (
  next: WorksheetData,
  previous: WorksheetData
): WorksheetData => {
  if (!next || typeof next !== 'object') return next;
  const pages = pagesOf(next);
  if (!pages.length) return next;
  const previousPages = pagesOf(previous);

  let touched = false;

  const nextPages = pages.map((page, pageIndex) => {
    const architecture = page.layoutArchitecture;
    if (!architecture?.legacyMirror) return page;

    const blocks = Array.isArray(architecture.blocks) ? architecture.blocks : [];
    if (!blocks.some((block) => !!block.legacySource)) return page;

    const previousBlocks = Array.isArray(previousPages[pageIndex]?.layoutArchitecture?.blocks)
      ? (previousPages[pageIndex]?.layoutArchitecture?.blocks as WorksheetBlock[])
      : [];

    const draft: Content = { ...(page as unknown as Content) };
    let changed = false;

    // 1) Panelde silinen bileşenler ham alandan da kaldırılır.
    const liveIds = new Set(blocks.map((block) => block.id).filter((id): id is string => !!id));
    const removedIndexes = new Map<string, number[]>();

    previousBlocks
      .filter((block) => block.id && !liveIds.has(block.id) && block.legacySource)
      .forEach((block) => {
        const source = block.legacySource as LegacyBlockSource;
        if (source.index === undefined) {
          if (asText(draft[source.field]).length) {
            draft[source.field] = '';
            changed = true;
          }
          return;
        }
        const list = removedIndexes.get(source.field) ?? [];
        list.push(source.index);
        removedIndexes.set(source.field, list);
      });

    removedIndexes.forEach((indexes, field) => {
      const items = readArray(draft, field);
      if (!items) return;
      const nextItems = [...items];
      [...indexes].sort((a, b) => b - a).forEach((index) => nextItems.splice(index, 1));
      writeArray(draft, field, nextItems);
      changed = true;
    });

    // Silinen öğelerden sonra kalan bileşenlerin ham indeksleri kaydırılır.
    let workingBlocks = blocks;
    if (removedIndexes.size) {
      workingBlocks = blocks.map((block) => {
        const source = block.legacySource;
        if (!source || source.index === undefined) return block;
        const indexes = removedIndexes.get(source.field);
        if (!indexes?.length) return block;
        const shift = indexes.filter((index) => index < (source.index as number)).length;
        return shift
          ? { ...block, legacySource: { ...source, index: (source.index as number) - shift } }
          : block;
      });
    }

    // 2) İçerik düzenlemeleri ham alanlara yazılır → şablon anında güncellenir.
    workingBlocks.forEach((block) => {
      const source = block.legacySource;
      if (!source) return;

      if (source.index === undefined) {
        if (source.field === 'title' || source.field === 'instruction') {
          const value = asText(contentOf(block).text);
          if (asText(draft[source.field]) !== value) {
            draft[source.field] = value;
            changed = true;
          }
          return;
        }
        const rows = contentOf(block).rows;
        if (Array.isArray(rows)) {
          if (JSON.stringify(draft[source.field] ?? null) !== JSON.stringify(rows)) {
            draft[source.field] = rows;
            changed = true;
          }
        }
        return;
      }

      const items = readArray(draft, source.field);
      if (!items) return;
      const current = items[source.index];
      const updated = writeLegacyItem(current, block);
      if (updated === current) return;
      const nextItems = [...items];
      nextItems[source.index] = updated;
      writeArray(draft, source.field, nextItems);
      changed = true;
    });

    // 3) Sıralama değişiklikleri ham listeye yansıtılır (kayıpsız permütasyon).
    const fields = new Set<string>();
    workingBlocks.forEach((block) => {
      const source = block.legacySource;
      if (source && source.index !== undefined) fields.add(source.field);
    });

    fields.forEach((field) => {
      const previousOrder = previousBlocks
        .filter((block) => block.legacySource?.field === field && block.legacySource.index !== undefined)
        .map((block) => block.legacySource?.index as number);
      const nextOrder = workingBlocks
        .filter((block) => block.legacySource?.field === field && block.legacySource.index !== undefined)
        .map((block) => block.legacySource?.index as number);

      const isSequential = previousOrder.length > 1 && previousOrder.every((value, i) => value === i);
      if (!isSequential || nextOrder.length !== previousOrder.length) return;
      if (nextOrder.every((value, i) => value === i)) return;
      if (new Set(nextOrder).size !== nextOrder.length) return;

      const items = readArray(draft, field);
      if (!items || items.length < nextOrder.length) return;

      writeArray(
        draft,
        field,
        nextOrder.map((originalIndex) => items[originalIndex])
      );
      changed = true;

      let position = 0;
      workingBlocks = workingBlocks.map((block) => {
        const source = block.legacySource;
        if (!source || source.field !== field || source.index === undefined) return block;
        const nextIndex = position++;
        return nextIndex === source.index ? block : { ...block, legacySource: { ...source, index: nextIndex } };
      });
    });

    if (!changed) return page;
    touched = true;
    return {
      ...draft,
      layoutArchitecture: { ...architecture, blocks: workingBlocks },
    } as unknown as SingleWorksheetData;
  });

  if (!touched) return next;
  return restoreShape(next, nextPages);
};

/* -------------------------------------------------------------------------- */
/* 4. Çoğaltma                                                                */
/* -------------------------------------------------------------------------- */

export interface LegacyDuplicateResult {
  data: WorksheetData;
  blockId: string;
}

/**
 * Legacy bileşeni ham içerikte gerçekten çoğaltır. Kopya, şablonun okuduğu
 * listeye eklenir; böylece sayfada ve panelde aynı anda görünür.
 * Sayfa düzeyi alanlarında (başlık/yönerge) çoğaltma anlamlı olmadığı için null döner.
 */
export const duplicateLegacyMirrorBlock = (
  data: WorksheetData,
  blockId: string
): LegacyDuplicateResult | null => {
  const pages = pagesOf(data);
  const pageIndex = pages.findIndex((page) =>
    (page.layoutArchitecture?.blocks ?? []).some((block) => block.id === blockId)
  );
  if (pageIndex < 0) return null;

  const page = pages[pageIndex];
  const blocks = page.layoutArchitecture?.blocks ?? [];
  const source = blocks.find((block) => block.id === blockId);
  if (!source?.legacySource || source.legacySource.index === undefined) return null;

  const field = source.legacySource.field;
  const items = readArray(page as unknown as Content, field);
  if (!items) return null;

  const nextItems = [...items, cloneValue(items[source.legacySource.index])];
  const copy: WorksheetBlock = {
    ...source,
    id: createBlockId(),
    content: cloneValue(source.content),
    legacySource: { field, index: nextItems.length - 1 },
  };

  const nextPage = {
    ...(page as unknown as Content),
    [field]: nextItems,
    layoutArchitecture: { ...page.layoutArchitecture, blocks: [...blocks, copy] },
  } as unknown as SingleWorksheetData;

  const nextPages = pages.map((item, index) => (index === pageIndex ? nextPage : item));
  return { data: restoreShape(data, nextPages), blockId: copy.id ?? '' };
};
