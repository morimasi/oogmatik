import type {
  HybridGeneratorMeta,
  HybridLayer,
  HybridObjectSpec,
} from '../../components/hybrid-editor/types/editor.types';
import { getLexendFont } from './vectorAssetRegistry';

/**
 * Hibrit stüdyo jeneratör katmanı — ortak A4 yerleşim motoru.
 *
 * Tüm dönüştürücü stratejiler (ızgara, kart, vektör) bu motoru kullanır. Böylece
 * 794×1123 A4 tuvalinde kenar boşlukları, satır yüksekliği, punto ve sayfa
 * bölünmesi tek yerden yönetilir; her üretici aynı görsel dili konuşur.
 *
 * Kurallar:
 * - Fabric nesneleri **saf JSON** olarak üretilir (canvas gerekmez) → jsdom'da test edilebilir.
 * - Her nesne `hxOrigin: 'generator'` + `hxGenerator` imzası taşır → yeniden üretimde
 *   yalnız bu katman tazelenir, kullanıcının ekledikleri korunur.
 * - Lexend tek yazı tipidir; metin kontrastı WCAG AA üstüdür.
 */

export const A4_WIDTH = 794; // 210mm @ 96 DPI
export const A4_HEIGHT = 1123; // 297mm @ 96 DPI

export const PAGE_MARGIN = { top: 64, right: 56, bottom: 64, left: 56 } as const;
export const CONTENT_WIDTH = A4_WIDTH - PAGE_MARGIN.left - PAGE_MARGIN.right;
export const CONTENT_HEIGHT = A4_HEIGHT - PAGE_MARGIN.top - PAGE_MARGIN.bottom;
export const FONT_FAMILY = 'Lexend, sans-serif';

/** Disleksi dostu, yüksek kontrastlı palet (WCAG AA/AAA). */
export const PALETTE = {
  ink: '#0F172A',
  body: '#1E293B',
  muted: '#475569',
  accent: '#4F46E5',
  accentSoft: '#EEF2FF',
  teal: '#0D9488',
  tealSoft: '#ECFDF5',
  amber: '#B45309',
  amberSoft: '#FEF3C7',
  rose: '#BE123C',
  roseSoft: '#FFE4E6',
  line: '#CBD5E1',
  gridLine: '#94A3B8',
  paper: '#FFFFFF',
} as const;

export const SERIES_COLORS = [
  PALETTE.accent,
  PALETTE.teal,
  PALETTE.amber,
  PALETTE.rose,
  '#7C3AED',
  '#0284C7',
] as const;

/**
 * Metin genişliği ölçümü.
 *
 * Lexend TTF önbellekte varsa gerçek glif ilerlemeleri (`opentype.js`) kullanılır;
 * böylece satır sarma Fabric `Textbox` ile aynı sonucu verir ve bloklar üst üste
 * binmez. Font yoksa sabit ortalama genişlikle güvenli tahmin yapılır.
 */
export const measureTextWidth = (text: string, fontSize: number): number => {
  const font = getLexendFont();
  if (font && typeof font.getAdvanceWidth === 'function') {
    try {
      const width = font.getAdvanceWidth(text, fontSize);
      if (Number.isFinite(width) && width > 0) return width;
    } catch {
      // Ölçüm başarısızsa tahmine düşülür.
    }
  }
  return text.length * fontSize * 0.54;
};

/** Metni verilen genişliğe göre satırlara böler; satır sonlarını korur. */
export const wrapText = (text: string, fontSize: number, maxWidth: number): string[] => {
  const clean = (text ?? '').replace(/\r\n/g, '\n');
  const paragraphs = clean.split('\n');
  const lines: string[] = [];
  paragraphs.forEach((paragraph) => {
    if (!paragraph.trim()) {
      lines.push('');
      return;
    }
    const words = paragraph.split(/\s+/).filter(Boolean);
    let current = '';
    words.forEach((word) => {
      const candidate = current ? `${current} ${word}` : word;
      if (!current || measureTextWidth(candidate, fontSize) <= maxWidth) {
        current = candidate;
        return;
      }
      lines.push(current);
      current = word;
    });
    if (current) lines.push(current);
  });
  return lines.length ? lines : [''];
};

export interface TextSpecOptions {
  text: string;
  left: number;
  top: number;
  width: number;
  meta: HybridGeneratorMeta;
  fontSize?: number;
  fill?: string;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  layer?: HybridLayer;
  kind?: string;
}

export const createTextSpec = (id: string, options: TextSpecOptions): HybridObjectSpec => ({
  type: 'Textbox',
  hxId: id,
  hxKind: options.kind ?? 'text',
  hxOrigin: 'generator',
  hxLayer: options.layer ?? 'content',
  hxGenerator: options.meta,
  text: options.text,
  left: options.left,
  top: options.top,
  width: options.width,
  fontSize: options.fontSize ?? 14,
  fontFamily: FONT_FAMILY,
  fill: options.fill ?? PALETTE.ink,
  fontWeight: options.bold ? '700' : '400',
  textAlign: options.align ?? 'left',
  lineHeight: options.lineHeight ?? 1.45,
  splitByGrapheme: false,
  editable: true,
  objectCaching: false,
});

export interface RectSpecOptions {
  left: number;
  top: number;
  width: number;
  height: number;
  meta: HybridGeneratorMeta;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  rx?: number;
  kind?: string;
  layer?: HybridLayer;
  selectable?: boolean;
  evented?: boolean;
}

export const createRectSpec = (id: string, options: RectSpecOptions): HybridObjectSpec => ({
  type: 'Rect',
  hxId: id,
  hxKind: options.kind ?? 'rect',
  hxOrigin: 'generator',
  hxLayer: options.layer ?? 'content',
  hxGenerator: options.meta,
  left: options.left,
  top: options.top,
  width: options.width,
  height: options.height,
  rx: options.rx ?? 10,
  ry: options.rx ?? 10,
  fill: options.fill ?? PALETTE.paper,
  stroke: options.stroke ?? PALETTE.line,
  strokeWidth: options.strokeWidth ?? 1.5,
  selectable: options.selectable ?? true,
  evented: options.evented ?? true,
  objectCaching: false,
});

export interface LineSpecOptions {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  meta: HybridGeneratorMeta;
  stroke?: string;
  strokeWidth?: number;
  dash?: number[];
}

export const createLineSpec = (id: string, options: LineSpecOptions): HybridObjectSpec => {
  const spec: HybridObjectSpec = {
    type: 'Line',
    hxId: id,
    hxKind: 'line',
    hxOrigin: 'generator',
    hxLayer: 'content',
    hxGenerator: options.meta,
    x1: options.x1,
    y1: options.y1,
    x2: options.x2,
    y2: options.y2,
    stroke: options.stroke ?? PALETTE.line,
    strokeWidth: options.strokeWidth ?? 1.5,
    strokeLineCap: 'round',
    objectCaching: false,
  };
  if (options.dash) spec.strokeDashArray = options.dash;
  return spec;
};

export interface CircleSpecOptions {
  left: number;
  top: number;
  radius: number;
  meta: HybridGeneratorMeta;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  kind?: string;
}

export const createCircleSpec = (id: string, options: CircleSpecOptions): HybridObjectSpec => ({
  type: 'Circle',
  hxId: id,
  hxKind: options.kind ?? 'circle',
  hxOrigin: 'generator',
  hxLayer: 'content',
  hxGenerator: options.meta,
  left: options.left,
  top: options.top,
  radius: options.radius,
  fill: options.fill ?? PALETTE.paper,
  stroke: options.stroke ?? PALETTE.line,
  strokeWidth: options.strokeWidth ?? 1.5,
  objectCaching: false,
});

export interface ImageSpecOptions {
  src: string;
  left: number;
  top: number;
  width: number;
  height: number;
  meta: HybridGeneratorMeta;
  scaleX?: number;
  scaleY?: number;
  kind?: string;
  origin?: 'generator' | 'generator-bg';
  selectable?: boolean;
  evented?: boolean;
}

export const createImageSpec = (id: string, options: ImageSpecOptions): HybridObjectSpec => ({
  type: 'Image',
  hxId: id,
  hxKind: options.kind ?? 'image',
  hxOrigin: options.origin ?? 'generator',
  hxLayer: 'content',
  hxGenerator: options.meta,
  src: options.src,
  left: options.left,
  top: options.top,
  width: options.width,
  height: options.height,
  scaleX: options.scaleX ?? 1,
  scaleY: options.scaleY ?? 1,
  selectable: options.selectable ?? true,
  evented: options.evented ?? true,
  objectCaching: false,
});

export interface TextFlowOptions {
  fontSize?: number;
  fill?: string;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  indent?: number;
  gapAfter?: number;
  layer?: HybridLayer;
  kind?: string;
}

/**
 * A4 akış motoru: nesneleri sayfa sayfa yerleştirir, taşma olduğunda
 * otomatik yeni sayfa açar. Kimlikler imza + sayfa + sıra ile deterministiktir.
 */
export class PageFlow {
  readonly pages: HybridObjectSpec[][] = [[]];
  private pageIndex = 0;
  private cursor: number = PAGE_MARGIN.top;
  private sequence = 0;

  constructor(
    private readonly meta: HybridGeneratorMeta,
    private readonly compact = false
  ) {}

  get generatorMeta(): HybridGeneratorMeta {
    return this.meta;
  }

  get page(): number {
    return this.pageIndex;
  }

  get y(): number {
    return this.cursor;
  }

  get remaining(): number {
    return A4_HEIGHT - PAGE_MARGIN.bottom - this.cursor;
  }

  get objectCount(): number {
    return this.pages.reduce((total, page) => total + page.length, 0);
  }

  get isEmpty(): boolean {
    return this.objectCount === 0;
  }

  newPage(): void {
    if (this.pages[this.pageIndex].length === 0 && this.cursor === PAGE_MARGIN.top) return;
    this.pageIndex += 1;
    this.pages[this.pageIndex] = [];
    this.cursor = PAGE_MARGIN.top;
  }

  /** Sığmıyorsa yeni sayfa açar; dönen değer sayfa değişti mi bilgisidir. */
  ensure(height: number): boolean {
    if (this.cursor + height <= A4_HEIGHT - PAGE_MARGIN.bottom) return false;
    this.newPage();
    return true;
  }

  nextId(kind: string): string {
    this.sequence += 1;
    return `g_${this.meta.signature.slice(0, 8)}_p${this.pageIndex}_${this.sequence}_${kind}`;
  }

  addObjects(specs: HybridObjectSpec[], height: number): void {
    if (!specs.length) return;
    this.pages[this.pageIndex].push(...specs);
    this.cursor += height;
  }

  spacer(height: number): void {
    this.cursor += height;
  }

  /** Metni sayfa sınırlarına göre bölerek yerleştirir. */
  text(text: string, options: TextFlowOptions = {}): number {
    const content = (text ?? '').trim();
    if (!content) return 0;
    const fontSize = options.fontSize ?? (this.compact ? 13 : 14);
    const lineHeight = options.lineHeight ?? 1.45;
    const lineBox = fontSize * lineHeight;
    const indent = options.indent ?? 0;
    const width = CONTENT_WIDTH - indent;
    const lines = wrapText(content, fontSize, width);
    let pending = [...lines];
    let consumed = 0;

    while (pending.length > 0) {
      const capacity = Math.max(1, Math.floor(this.remaining / lineBox));
      const slice = pending.slice(0, capacity);
      pending = pending.slice(slice.length);
      if (!slice.length) {
        this.newPage();
        continue;
      }
      const height = Math.round(slice.length * lineBox);
      this.addObjects(
        [
          createTextSpec(this.nextId(options.kind ?? 'text'), {
            text: slice.join('\n'),
            left: PAGE_MARGIN.left + indent,
            top: this.cursor,
            width,
            fontSize,
            fill: options.fill ?? PALETTE.body,
            bold: options.bold,
            align: options.align,
            lineHeight,
            layer: options.layer,
            kind: options.kind,
            meta: this.meta,
          }),
        ],
        height
      );
      consumed += height;
      if (pending.length > 0) this.newPage();
    }

    const gap = options.gapAfter ?? 6;
    this.spacer(gap);
    return consumed + gap;
  }

  /** Sayfa başlığı (+ isteğe bağlı rozet) ve alt çizgi. */
  heading(text: string, options: { badge?: string; fontSize?: number } = {}): number {
    let consumed = 0;
    if (options.badge) {
      consumed += this.text(options.badge.toUpperCase(), {
        fontSize: 9,
        bold: true,
        fill: PALETTE.accent,
        gapAfter: 2,
        kind: 'badge',
      });
    }
    consumed += this.text(text, {
      fontSize: options.fontSize ?? 20,
      bold: true,
      fill: PALETTE.ink,
      gapAfter: 4,
      kind: 'heading',
    });
    this.rule(PALETTE.accent, 2);
    consumed += 10;
    return consumed;
  }

  rule(color: string = PALETTE.line, strokeWidth = 1): void {
    this.ensure(strokeWidth + 8);
    const y = this.cursor;
    this.addObjects(
      [
        createLineSpec(this.nextId('rule'), {
          x1: PAGE_MARGIN.left,
          y1: y,
          x2: A4_WIDTH - PAGE_MARGIN.right,
          y2: y,
          stroke: color,
          strokeWidth,
          meta: this.meta,
        }),
      ],
      strokeWidth + 8
    );
  }

  /**
   * Nesneleri imleci ilerletmeden geçerli sayfaya ekler.
   * `ColumnFlow` kendi dikey imlecini yönettiği için gerekir.
   */
  placeObjects(specs: HybridObjectSpec[]): void {
    if (!specs.length) return;
    this.pages[this.pageIndex].push(...specs);
  }

  /** Geçerli sayfanın kalanını tüketir; sonraki içerik yeni sayfada başlar. */
  consumeRemaining(): void {
    this.cursor = A4_HEIGHT - PAGE_MARGIN.bottom;
  }

  /**
   * Çok sütunlu akış. Başlık/yönerge sonrası çağrılır; sütunlar mevcut
   * imleçten başlar ve taşma olduğunda sıradaki sütuna, o da yoksa yeni
   * sayfaya geçer. A4 içerik genişliği korunur.
   */
  columns<T>(
    options: { columns: 1 | 2 | 3; gap?: number },
    write: (column: ColumnFlow) => T
  ): T {
    const count = Math.max(1, Math.min(3, Math.floor(options.columns))) as 1 | 2 | 3;
    const gap = Math.max(0, options.gap ?? 16);
    const column = new ColumnFlow(this, count, gap, this.cursor);
    const result = write(column);
    this.consumeRemaining();
    return result;
  }

}

/**
 * Sütun akışı — tek bir yazma yüzeyi, arka planda sütun/sayfa değiştirir.
 *
 * `left` ve `width` her sütun geçişinde güncellenir; `text()` ve
 * `addObjects()` daima geçerli sütuna yazar. Böylece üretici kod tek sütun
 * mantığıyla yazılır, çok sütunlu düzen otomatik kurulur.
 */
export class ColumnFlow {
  private columnIndex = 0;
  private cursorY: number;

  constructor(
    private readonly flow: PageFlow,
    private readonly count: 1 | 2 | 3,
    private readonly gap: number,
    startY: number
  ) {
    this.cursorY = startY;
  }

  get column(): number {
    return this.columnIndex;
  }

  get width(): number {
    return Math.floor((CONTENT_WIDTH - this.gap * (this.count - 1)) / this.count);
  }

  get left(): number {
    return PAGE_MARGIN.left + this.columnIndex * (this.width + this.gap);
  }

  get y(): number {
    return this.cursorY;
  }

  get remaining(): number {
    return A4_HEIGHT - PAGE_MARGIN.bottom - this.cursorY;
  }

  /** Sütun/sayfa taşarsa bir sonrakine geçer; sığıyorsa `false`. */
  ensure(height: number): boolean {
    if (height <= this.remaining) return false;
    this.spill();
    return true;
  }

  addObjects(specs: HybridObjectSpec[], height: number): void {
    if (!specs.length) return;
    this.flow.placeObjects(specs);
    this.cursorY += height;
  }

  spacer(height: number): void {
    this.cursorY += height;
  }

  text(text: string, options: TextFlowOptions = {}): number {
    const content = (text ?? '').trim();
    if (!content) return 0;
    const fontSize = options.fontSize ?? 11;
    const lineHeight = options.lineHeight ?? 1.5;
    const lineBox = fontSize * lineHeight;
    const indent = options.indent ?? 0;
    const lines = wrapText(content, fontSize, Math.max(20, this.width - indent));
    let pending = [...lines];
    let consumed = 0;

    while (pending.length > 0) {
      // Kalan satır sığmıyorsa sıradaki sütuna/sayfaya geçilir.
      this.spillIfNeeded(lineBox);
      const capacity = Math.max(1, Math.floor(this.remaining / lineBox));
      const slice = pending.slice(0, capacity);
      pending = pending.slice(slice.length);
      if (!slice.length) break;
      const height = Math.round(slice.length * lineBox);
      this.addObjects(
        [
          createTextSpec(this.flow.nextId(options.kind ?? 'column-text'), {
            text: slice.join('\n'),
            left: this.left + indent,
            top: this.cursorY,
            width: Math.max(20, this.width - indent),
            fontSize,
            fill: options.fill ?? PALETTE.body,
            bold: options.bold,
            align: options.align,
            lineHeight,
            layer: options.layer,
            kind: options.kind,
            meta: this.flow.generatorMeta,
          }),
        ],
        height
      );
      consumed += height;
    }

    const gapAfter = options.gapAfter ?? 6;
    this.spacer(gapAfter);
    return consumed + gapAfter;
  }

  private spillIfNeeded(height: number): boolean {
    if (height <= this.remaining) return false;
    this.spill();
    return true;
  }

  private spill(): void {
    if (this.columnIndex + 1 < this.count) {
      this.columnIndex += 1;
      this.cursorY = PAGE_MARGIN.top;
      return;
    }
    this.flow.newPage();
    this.columnIndex = 0;
    this.cursorY = PAGE_MARGIN.top;
  }
}

export interface PathSpecOptions {
  /** Sahne koordinatında `path d` (left/top = 0) veya yerel koordinat. */
  path: string;
  meta: HybridGeneratorMeta;
  left?: number;
  top?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  fillRule?: 'nonzero' | 'evenodd';
  strokeUniform?: boolean;
  kind?: string;
  layer?: HybridLayer;
  selectable?: boolean;
  evented?: boolean;
}

/** Vektörel `Path` nesnesi — QR, geometri ve ikon üretiminin ortak yüzeyi. */
export const createPathSpec = (id: string, options: PathSpecOptions): HybridObjectSpec => ({
  type: 'Path',
  hxId: id,
  hxKind: options.kind ?? 'path',
  hxOrigin: 'generator',
  hxLayer: options.layer ?? 'content',
  hxGenerator: options.meta,
  path: options.path,
  left: options.left ?? 0,
  top: options.top ?? 0,
  fill: options.fill ?? PALETTE.ink,
  stroke: options.stroke ?? 'transparent',
  strokeWidth: options.strokeWidth ?? 0,
  strokeUniform: options.strokeUniform ?? true,
  fillRule: options.fillRule ?? 'nonzero',
  selectable: options.selectable ?? true,
  evented: options.evented ?? true,
  objectCaching: false,
});

/** Boş bir A4 vektör katmanı anlık görüntüsü. */
export const emptyPageSnapshot = (): { json: string; width: number; height: number; zoom: number } => ({
  json: JSON.stringify({ version: '6.0.0', objects: [] }),
  width: A4_WIDTH,
  height: A4_HEIGHT,
  zoom: 1,
});

/** Nesne listesini Fabric uyumlu anlık görüntü JSON'una çevirir. */
export const snapshotFromObjects = (
  objects: HybridObjectSpec[]
): { json: string; width: number; height: number; zoom: number } => ({
  json: JSON.stringify({ version: '6.0.0', objects }),
  width: A4_WIDTH,
  height: A4_HEIGHT,
  zoom: 1,
});
