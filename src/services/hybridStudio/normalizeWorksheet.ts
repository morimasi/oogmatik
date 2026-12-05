import type { GridCellInput } from './strategies/buildFabricGrid';

/**
 * Etkinlik verisi normalizasyonu.
 *
 * 61 etkinlik + dinamik `INFOGRAPHIC_*` türleri tek bir ortak şekle indirgenir:
 * başlık, yönerge, paragraflar, maddeler/sorular, ızgaralar, tablolar, grafikler
 * ve SVG/görseller. Böylece dönüştürücü stratejiler etkinlik türünü bilmeden
 * çalışır ve hiçbir türde boş sayfa oluşmaz (Kural #0).
 *
 * Güvenlik: `answer`, `correctAnswer`, `solution` alanları **hiç okunmaz**;
 * öğrenci nüshasına cevap sızmaz.
 */

export interface NormalizedItem {
  text: string;
  hint?: string;
  options?: string[];
  label?: string;
}

export interface NormalizedGrid {
  rows: number;
  cols: number;
  cells: GridCellInput[];
  caption?: string;
}

export interface NormalizedTable {
  headers?: string[];
  rows: string[][];
  caption?: string;
}

export interface NormalizedChart {
  kind: 'bar' | 'line' | 'pie';
  labels: string[];
  values: number[];
  caption?: string;
}

export interface NormalizedSheet {
  title: string;
  instruction: string;
  paragraphs: string[];
  items: NormalizedItem[];
  grids: NormalizedGrid[];
  tables: NormalizedTable[];
  charts: NormalizedChart[];
  svgs: Array<{ svg: string; caption?: string }>;
  images: Array<{ src: string; caption?: string }>;
  pedagogicalNote: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export const asText = (value: unknown): string => {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
};

const firstText = (record: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const text = asText(record[key]);
    if (text) return text;
  }
  return '';
};

const firstArray = (record: Record<string, unknown>, keys: string[]): unknown[] | null => {
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value) && value.length > 0) return value;
  }
  return null;
};

const optionList = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const options = value
    .map((entry) => {
      if (isRecord(entry)) return firstText(entry, ['text', 'label', 'value', 'title', 'option']);
      return asText(entry);
    })
    .map((option) => option.replace(/^[A-Ea-e]\)\s*/, '').trim())
    .filter(Boolean);
  return options.length ? options : undefined;
};

const ITEM_TEXT_KEYS = [
  'text',
  'questionText',
  'question',
  'prompt',
  'sentence',
  'word',
  'term',
  'phrase',
  'title',
  'label',
  'left',
  'name',
  'content',
  'value',
  'number',
];

const ITEM_ARRAY_KEYS = [
  'items',
  'questions',
  'exercises',
  'sorular',
  'sentences',
  'words',
  'cards',
  'problems',
  'wordProblems',
  'riddles',
  'pairs',
  'terms',
  'clues',
  'clocks',
  'sequences',
  'steps',
  'levels',
  'pyramids',
  'numbers',
];

const normalizeItem = (entry: unknown, index: number): NormalizedItem | null => {
  if (typeof entry === 'string' || typeof entry === 'number') {
    const text = asText(entry);
    return text ? { text } : null;
  }
  if (!isRecord(entry)) return null;
  const text = firstText(entry, ITEM_TEXT_KEYS);
  const options = optionList(entry.options ?? entry.choices ?? entry.siklar);
  const hint = firstText(entry, ['right', 'match', 'translation', 'meaning', 'hint']);
  const label = firstText(entry, ['type', 'badge', 'category']);
  if (!text && !options) return null;
  const item: NormalizedItem = { text: text || `Soru ${index + 1}` };
  if (hint) item.hint = hint;
  if (options) item.options = options;
  if (label) item.label = label;
  return item;
};

const cellFrom = (value: unknown): GridCellInput => {
  // Bulmaca ızgaralarında 0 = boş hücre (FutoshikiSheet ve diğerleri `val || ''` basar).
  if (value === null || value === undefined || value === '' || value === 0) {
    return { value: '', blank: true };
  }
  if (isRecord(value)) {
    const text = firstText(value, ['value', 'text', 'letter', 'number', 'content', 'label']);
    const given = value.given === true || value.fixed === true || value.locked === true;
    return { value: text, given: given || (!!text && value.blank !== true), blank: value.blank === true };
  }
  return { value: asText(value), given: true };
};

const gridFromMatrix = (value: unknown): NormalizedGrid | null => {
  if (!Array.isArray(value) || value.length === 0) return null;
  if (!value.some((row) => Array.isArray(row))) return null;
  const rows = value.length;
  const cols = Math.max(
    ...value.map((row) => (Array.isArray(row) ? row.length : 0)),
    1
  );
  const cells: GridCellInput[] = [];
  for (let row = 0; row < rows; row += 1) {
    const source = Array.isArray(value[row]) ? (value[row] as unknown[]) : [];
    for (let col = 0; col < cols; col += 1) {
      cells.push(cellFrom(source[col]));
    }
  }
  return { rows, cols, cells };
};

const gridFromCells = (cells: unknown, colsHint: unknown): NormalizedGrid | null => {
  if (!Array.isArray(cells) || cells.length === 0) return null;
  const numericCols = typeof colsHint === 'number' ? colsHint : Number.parseInt(asText(colsHint), 10);
  const cols = Number.isFinite(numericCols) && numericCols > 0 ? Math.min(26, numericCols) : Math.ceil(Math.sqrt(cells.length));
  const rows = Math.ceil(cells.length / cols);
  const normalized: GridCellInput[] = cells.map((cell) => cellFrom(cell));
  while (normalized.length < rows * cols) normalized.push({ value: '', blank: true });
  return { rows, cols, cells: normalized };
};

const chartFromPayload = (value: unknown): NormalizedChart | null => {
  if (!isRecord(value)) return null;
  const rawData = Array.isArray(value.veri)
    ? value.veri
    : Array.isArray(value.data)
      ? value.data
      : Array.isArray(value.values)
        ? value.values
        : null;
  if (!rawData || !rawData.length) return null;

  const labels: string[] = [];
  const values: number[] = [];
  rawData.forEach((entry, index) => {
    if (isRecord(entry)) {
      const label = firstText(entry, ['etiket', 'label', 'name', 'kategori', 'category']);
      const numeric = Number(entry.deger ?? entry.value ?? entry.amount ?? entry.count ?? 0);
      if (label) {
        labels.push(label);
        values.push(Number.isFinite(numeric) ? numeric : 0);
      }
      return;
    }
    const numeric = Number(entry);
    if (Number.isFinite(numeric)) {
      labels.push(`Değer ${index + 1}`);
      values.push(numeric);
    }
  });
  if (!labels.length) return null;

  const tip = asText(value.tip ?? value.type ?? value.kind).toLocaleLowerCase('tr-TR');
  const kind: NormalizedChart['kind'] = tip.includes('pasta')
    ? 'pie'
    : tip.includes('çizgi') || tip.includes('cizgi') || tip.includes('line')
      ? 'line'
      : 'bar';
  const caption = firstText(value, ['baslik', 'title', 'caption', 'soruMetni']);
  return { kind, labels, values, ...(caption ? { caption } : {}) };
};

const SVG_PATTERN = /<svg[\s>]/i;

const findSvg = (record: Record<string, unknown>, caption?: string): NormalizedSheet['svgs'][number] | null => {
  for (const key of ['svg', 'svgCode', 'svgString', 'svgMarkup', 'vector']) {
    const value = record[key];
    if (typeof value === 'string' && SVG_PATTERN.test(value)) {
      return caption ? { svg: value, caption } : { svg: value };
    }
  }
  return null;
};

const findImage = (record: Record<string, unknown>, caption?: string): NormalizedSheet['images'][number] | null => {
  for (const key of ['src', 'url', 'imageUrl', 'image', 'dataUrl']) {
    const value = record[key];
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.startsWith('data:image/') || /^https?:\/\//i.test(trimmed)) {
        return caption ? { src: trimmed, caption } : { src: trimmed };
      }
    }
  }
  return null;
};

/** Modern blok katmanını ortak şekle indirger. */
const consumeBlocks = (blocks: unknown[], sheet: NormalizedSheet): void => {
  blocks.forEach((rawBlock) => {
    if (!isRecord(rawBlock)) return;
    const type = asText(rawBlock.type);
    const content = isRecord(rawBlock.content) ? rawBlock.content : {};
    const caption = firstText(content, ['title', 'caption', 'heading']) || undefined;

    switch (type) {
      case 'header': {
        if (!sheet.title) sheet.title = firstText(content, ['title', 'heading']);
        if (!sheet.instruction) sheet.instruction = firstText(content, ['instruction', 'description']);
        break;
      }
      case 'text':
      case 'cloze_test': {
        const text = firstText(content, ['text', 'paragraph', 'content']);
        if (text) sheet.paragraphs.push(text);
        break;
      }
      case 'grid': {
        const grid =
          gridFromCells(content.cells, content.cols ?? content.columns) ?? gridFromMatrix(content.cells);
        if (grid) {
          if (caption) grid.caption = caption;
          sheet.grids.push(grid);
        }
        break;
      }
      case 'table': {
        const rows = Array.isArray(content.rows) ? content.rows : Array.isArray(content.data) ? content.data : [];
        if (rows.length) {
          const headers = Array.isArray(content.headers)
            ? content.headers.map((header) => asText(header))
            : undefined;
          sheet.tables.push({
            rows: rows.map((row) =>
              Array.isArray(row) ? row.map((cell) => asText(cell)) : [asText(row)]
            ),
            ...(headers ? { headers } : {}),
            ...(caption ? { caption } : {}),
          });
        }
        break;
      }
      case 'match_columns': {
        const left = (content.leftColumn ?? content.left ?? []) as unknown[];
        const right = (content.rightColumn ?? content.right ?? []) as unknown[];
        const count = Math.max(Array.isArray(left) ? left.length : 0, Array.isArray(right) ? right.length : 0);
        if (count) {
          const rows: string[][] = [];
          for (let index = 0; index < count; index += 1) {
            rows.push([
              asText(Array.isArray(left) ? left[index] : ''),
              asText(Array.isArray(right) ? right[index] : ''),
            ]);
          }
          sheet.tables.push({ headers: ['Sol', 'Sağ'], rows, ...(caption ? { caption } : {}) });
        }
        break;
      }
      case 'categorical_sorting': {
        const categories = Array.isArray(content.categories) ? content.categories : [];
        if (categories.length) {
          const headers: string[] = [];
          const columns: string[][] = [];
          categories.forEach((category) => {
            if (!isRecord(category)) return;
            headers.push(firstText(category, ['title', 'name', 'label']) || `Grup ${headers.length + 1}`);
            const entries = Array.isArray(category.items) ? category.items : [];
            columns.push(entries.map((entry) => asText(entry)));
          });
          const rowCount = Math.max(...columns.map((column) => column.length), 0);
          const rows: string[][] = [];
          for (let index = 0; index < rowCount; index += 1) {
            rows.push(columns.map((column) => column[index] ?? ''));
          }
          if (headers.length) {
            sheet.tables.push({ headers, rows, ...(caption ? { caption } : {}) });
          }
        }
        break;
      }
      case 'dual_column': {
        const rows: string[][] = [];
        const side = (value: unknown): string[] => {
          if (Array.isArray(value)) return value.map((entry) => asText(entry));
          if (isRecord(value)) {
            const list = Array.isArray(value.items) ? value.items : Array.isArray(value.grid) ? value.grid : [];
            return list.map((entry) => asText(entry));
          }
          return [];
        };
        const left = side(content.left);
        const right = side(content.right);
        const count = Math.max(left.length, right.length);
        for (let index = 0; index < count; index += 1) {
          rows.push([left[index] ?? '', right[index] ?? '']);
        }
        if (count) sheet.tables.push({ rows, ...(caption ? { caption } : {}) });
        break;
      }
      case 'question':
      case 'logic_card':
      case 'footer_validation':
      case 'visual_clue_card': {
        const item = normalizeItem(content, sheet.items.length);
        if (item) {
          if (caption && !item.label) item.label = caption;
          sheet.items.push(item);
        }
        break;
      }
      case 'svg_shape': {
        const found = findSvg({ ...content, svg: content.svg ?? content.path ?? content.d }, caption);
        if (found) sheet.svgs.push(found);
        break;
      }
      case 'image': {
        const found = findImage(content, caption);
        if (found) sheet.images.push(found);
        break;
      }
      case 'neuro_marker': {
        const text = firstText(content, ['label', 'text', 'title']);
        if (text) sheet.paragraphs.push(text);
        break;
      }
      default:
        break;
    }
  });
};

/** Tek bir sayfa/etkinlik verisini ortak şekle indirger. */
export const normalizeSheet = (page: unknown): NormalizedSheet => {
  const sheet: NormalizedSheet = {
    title: '',
    instruction: '',
    paragraphs: [],
    items: [],
    grids: [],
    tables: [],
    charts: [],
    svgs: [],
    images: [],
    pedagogicalNote: '',
  };
  if (!isRecord(page)) return sheet;

  const roots: Record<string, unknown>[] = [page];
  if (isRecord(page.content)) roots.push(page.content);
  if (isRecord(page.data)) roots.push(page.data);
  // Blok katmanı `page` üzerinden zaten okunuyor; ikinci kez toplanmasın diye
  // aynı dizi bir kez işlenir (çift kart/hücre üretimini engeller).
  const consumedBlocks = new Set<unknown>();
  if (isRecord(page.layoutArchitecture)) roots.push(page.layoutArchitecture);

  roots.forEach((root) => {
    if (!sheet.title) sheet.title = firstText(root, ['title', 'baslik', 'heading']);
    if (!sheet.instruction) {
      sheet.instruction = firstText(root, ['instruction', 'instructions', 'yönerge', 'yonerge', 'description']);
    }
    if (!sheet.pedagogicalNote) {
      sheet.pedagogicalNote = firstText(root, ['pedagogicalNote', 'pedagojikNot', 'teacherNote']);
    }

    // Paragraflar / hikâye
    const paragraphs = root.paragraphs ?? root.hikaye ?? root.metin;
    if (Array.isArray(paragraphs) && sheet.paragraphs.length === 0) {
      paragraphs.forEach((entry) => {
        const text = asText(entry);
        if (text) sheet.paragraphs.push(text);
      });
    }
    const storyText = asText(root.story) || asText(root.text);
    if (!Array.isArray(paragraphs) && storyText.length > 120 && sheet.paragraphs.length === 0) {
      sheet.paragraphs.push(storyText);
    }

    // Maddeler / sorular
    if (sheet.items.length === 0) {
      const array = firstArray(root, ITEM_ARRAY_KEYS);
      if (array) {
        array.forEach((entry, index) => {
          const item = normalizeItem(entry, index);
          if (item) sheet.items.push(item);
        });
      }
    }

    // Izgaralar
    if (sheet.grids.length === 0) {
      const matrix = gridFromMatrix(root.grid) ?? gridFromMatrix(root.matrix);
      if (matrix) sheet.grids.push(matrix);
      if (!matrix) {
        const cells = gridFromCells(
          root.cells ?? root.cellGrid,
          root.cols ?? root.columns ?? root.size ?? root.gridSize
        );
        if (cells) sheet.grids.push(cells);
      }
      if (Array.isArray(root.puzzles)) {
        root.puzzles.forEach((puzzle, index) => {
          if (!isRecord(puzzle)) return;
          const grid =
            gridFromMatrix(puzzle.grid) ??
            gridFromMatrix(puzzle.board) ??
            gridFromCells(puzzle.cells, puzzle.size ?? puzzle.cols);
          if (grid) {
            grid.caption = firstText(puzzle, ['title', 'caption']) || `Bulmaca ${index + 1}`;
            sheet.grids.push(grid);
          }
        });
      }
    }

    // Tablolar
    if (sheet.tables.length === 0 && Array.isArray(root.rows) && root.rows.some((row) => Array.isArray(row))) {
      const headers = Array.isArray(root.headers) ? root.headers.map((header) => asText(header)) : undefined;
      sheet.tables.push({
        rows: (root.rows as unknown[]).map((row) =>
          Array.isArray(row) ? row.map((cell) => asText(cell)) : [asText(row)]
        ),
        ...(headers ? { headers } : {}),
      });
    }

    // Grafikler
    if (sheet.charts.length === 0) {
      const chart = chartFromPayload(root.grafik ?? root.graphic ?? root.chart);
      if (chart) sheet.charts.push(chart);
      if (Array.isArray(root.grafikler)) {
        root.grafikler.forEach((entry) => {
          const parsed = chartFromPayload(entry);
          if (parsed) sheet.charts.push(parsed);
        });
      }
    }

    // SVG / görsel
    if (sheet.svgs.length === 0 && sheet.images.length === 0) {
      const svg = findSvg(root);
      if (svg) sheet.svgs.push(svg);
      const image = findImage(root);
      if (image) sheet.images.push(image);
    }

    // Modern blok katmanı
    let blocks: unknown[] | null = null;
    if (Array.isArray(root.blocks)) blocks = root.blocks;
    else if (isRecord(root.layoutArchitecture) && Array.isArray(root.layoutArchitecture.blocks)) {
      blocks = root.layoutArchitecture.blocks;
    }
    if (blocks && blocks.length && !consumedBlocks.has(blocks)) {
      consumedBlocks.add(blocks);
      consumeBlocks(blocks, sheet);
    }
  });

  // Aynı içerik iki kez toplanmasın (kök + content aynı alanı taşıyabilir).
  sheet.paragraphs = Array.from(new Set(sheet.paragraphs));
  return sheet;
};

/** Etkinlik verisinin hiç görsel/içerik üretip üretmeyeceğini söyler. */
export const isEmptySheet = (sheet: NormalizedSheet): boolean =>
  !sheet.title &&
  !sheet.instruction &&
  sheet.paragraphs.length === 0 &&
  sheet.items.length === 0 &&
  sheet.grids.length === 0 &&
  sheet.tables.length === 0 &&
  sheet.charts.length === 0 &&
  sheet.svgs.length === 0 &&
  sheet.images.length === 0;
