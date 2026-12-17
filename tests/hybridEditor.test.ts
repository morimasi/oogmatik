import { describe, expect, it } from 'vitest';
import {
  A4_HEIGHT,
  A4_WIDTH,
  DEFAULT_MARGINS,
  WHITEBOARD_HEIGHT,
  WHITEBOARD_WIDTH,
  createEmptyDocument,
  createEmptyPage,
  emptySnapshot,
} from '../src/components/hybrid-editor/types/editor.types';
import {
  DRAFT_MAX_BYTES,
  clearHybridDraft,
  hybridDraftKey,
  readHybridDraft,
  writeHybridDraft,
  type StorageLike,
} from '../src/services/hybridEditorDraftService';
import { VECTOR_STAMPS } from '../src/components/hybrid-editor/utils/vectorStamps';
import {
  HYBRID_TEMPLATES,
  countDocumentWords,
  getBackgroundPatternStyle,
} from '../src/components/hybrid-editor/utils/documentTemplates';
import {
  exportSvgFile,
  parseHybridDocumentJson,
} from '../src/components/hybrid-editor/utils/exportEngine';
import {
  renderLatexToHtml,
  renderLatexToSvg,
  QUICK_FORMULAS,
} from '../src/components/hybrid-editor/utils/mathRenderer';
import { buildQrMatrix, generateQrSvg } from '../src/components/hybrid-editor/utils/qrCodeGenerator';

const memoryStorage = (): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
};

describe('Hibrit editör — belge fabrikaları', () => {
  it('A4 ölçüleri ve varsayılan belge şemasını üretir', () => {
    expect(A4_WIDTH).toBe(794);
    expect(A4_HEIGHT).toBe(1123);

    const doc = createEmptyDocument('Deneme');
    expect(doc.schemaVersion).toBe(1);
    expect(doc.mode).toBe('document');
    expect(doc.title).toBe('Deneme');
    expect(doc.pages).toHaveLength(1);
    expect(doc.pages[0].margins).toEqual(DEFAULT_MARGINS);
    expect(doc.whiteboard.canvas.width).toBe(WHITEBOARD_WIDTH);
    expect(doc.whiteboard.canvas.height).toBe(WHITEBOARD_HEIGHT);
    expect(doc.activePageId).toBe(doc.pages[0].id);
  });

  it('sayfa kimlikleri benzersiz ve numaralandırma doğru', () => {
    const first = createEmptyPage(0);
    const second = createEmptyPage(1);
    expect(first.id).not.toBe(second.id);
    expect(first.name).toBe('Sayfa 1');
    expect(second.name).toBe('Sayfa 2');
    expect(JSON.parse(first.canvas.json)).toMatchObject({ objects: [] });
  });

  it('boş anlık görüntü geçerli ve şeffaf Fabric JSON içerir', () => {
    const snapshot = emptySnapshot(100, 200);
    expect(snapshot.width).toBe(100);
    expect(snapshot.height).toBe(200);
    expect(snapshot.zoom).toBe(1);
    const parsed = JSON.parse(snapshot.json);
    expect(parsed.objects).toEqual([]);
    expect(parsed.background).toBeUndefined();
  });
});

describe('Hibrit editör — cihaz taslağı', () => {
  it('yazar, okur ve temizler', () => {
    const storage = memoryStorage();
    const json = JSON.stringify(createEmptyDocument('Taslak'));

    const written = writeHybridDraft(json, { title: 'Taslak' }, storage, 'user-1');
    expect(written.ok).toBe(true);
    expect(storage.data.has(hybridDraftKey('user-1'))).toBe(true);

    const read = readHybridDraft(storage, 'user-1');
    expect(read?.title).toBe('Taslak');
    expect(read?.json).toBe(json);
    expect(read?.bytes).toBeGreaterThan(0);

    expect(clearHybridDraft(storage, 'user-1')).toBe(true);
    expect(readHybridDraft(storage, 'user-1')).toBeNull();
  });

  it('kullanıcıya göre ayrı yuva kullanır', () => {
    const storage = memoryStorage();
    writeHybridDraft('{"a":1}', { title: 'A' }, storage, 'user-a');
    writeHybridDraft('{"b":2}', { title: 'B' }, storage, 'user-b');
    expect(readHybridDraft(storage, 'user-a')?.json).toBe('{"a":1}');
    expect(readHybridDraft(storage, 'user-b')?.json).toBe('{"b":2}');
  });

  it('boyut sınırını aşan taslağı reddeder ve öncekini korur', () => {
    const storage = memoryStorage();
    writeHybridDraft('{"a":1}', { title: 'kucuk' }, storage);

    const tooLarge = 'x'.repeat(DRAFT_MAX_BYTES + 1);
    const result = writeHybridDraft(tooLarge, { title: 'buyuk' }, storage);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('too-large');
    expect(readHybridDraft(storage)?.json).toBe('{"a":1}');
  });

  it('depolama yoksa güvenli biçimde başarısız olur', () => {
    const result = writeHybridDraft('{}', {}, null);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('unavailable');
    expect(readHybridDraft(null)).toBeNull();
  });

  it('bozuk kaydı yok sayar', () => {
    const storage = memoryStorage();
    storage.setItem(hybridDraftKey(), '{bozuk-json');
    expect(readHybridDraft(storage)).toBeNull();
  });
});

describe('Hibrit editör — vektör damgaları, şablonlar ve SVG çıktı', () => {
  it('tüm pedagojik vektör damgaları geçerli SVG içerir', () => {
    expect(VECTOR_STAMPS.length).toBeGreaterThanOrEqual(8);
    VECTOR_STAMPS.forEach((stamp) => {
      expect(stamp.svg).toContain('<svg');
      expect(stamp.svg).toContain('</svg>');
      expect(stamp.label.length).toBeGreaterThan(2);
    });
  });

  it('hazır şablonlar geçerli belge şeması ve kelime sayısı üretir', () => {
    expect(HYBRID_TEMPLATES.length).toBeGreaterThanOrEqual(3);
    HYBRID_TEMPLATES.forEach((tpl) => {
      const doc = tpl.build();
      expect(doc.schemaVersion).toBe(1);
      expect(doc.pages.length).toBeGreaterThanOrEqual(1);
      const parsed = parseHybridDocumentJson(JSON.stringify(doc));
      expect(parsed.ok).toBe(true);
    });

    const readingDoc = HYBRID_TEMPLATES[0].build();
    const stats = countDocumentWords(readingDoc);
    expect(stats.words).toBeGreaterThan(10);
    expect(stats.chars).toBeGreaterThan(40);
  });

  it('kağıt arka plan desenleri doğru CSS stilleri üretir', () => {
    expect(getBackgroundPatternStyle('blank')).toEqual({});
    expect(getBackgroundPatternStyle('lined').backgroundImage).toContain('repeating-linear-gradient');
    expect(getBackgroundPatternStyle('grid').backgroundImage).toContain('linear-gradient');
    expect(getBackgroundPatternStyle('dots').backgroundImage).toContain('radial-gradient');
  });

  it('geçersiz SVG içeriğini reddeder', () => {
    const res = exportSvgFile('gecersiz-icerik', 'test');
    expect(res.ok).toBe(false);
  });
});

describe('Hibrit editör — KaTeX matematik & QR kod vektör motoru', () => {
  it('LaTeX formüllerini HTML formatında render eder', () => {
    const res = renderLatexToHtml('\\frac{1}{2}');
    expect(res.ok).toBe(true);
    expect(res.html).toContain('katex');
  });

  it('boş formülde hata döndürür', () => {
    const res = renderLatexToHtml('   ');
    expect(res.ok).toBe(false);
    expect(res.error).toBeDefined();
  });

  it('LaTeX formüllerini tuvale uygun SVG formatına dönüştürür', () => {
    const res = renderLatexToSvg('E = mc^2', { fontSize: 28, color: '#4f46e5' });
    expect(res.ok).toBe(true);
    expect(res.svg).toContain('<svg');
    expect(res.svg).toContain('foreignObject');
    expect(res.svg).toContain('#4f46e5');
  });

  it('tüm hızlı formül şablonları geçerli LaTeX içerir', () => {
    expect(QUICK_FORMULAS.length).toBeGreaterThanOrEqual(10);
    QUICK_FORMULAS.forEach((item) => {
      const res = renderLatexToHtml(item.latex);
      expect(res.ok).toBe(true);
    });
  });

  it('URL ve metin için gerçek ISO/IEC 18004 QR matrisi ve SVG üretir', () => {
    const shortRes = buildQrMatrix('https://bdmind.org/test');
    const size = shortRes.matrix.length;
    expect(size).toBe(shortRes.version * 4 + 17);
    // Sol-üst bulucu deseni (7x7 çerçeve + 3x3 merkez)
    expect(shortRes.matrix[0][0]).toBe(true);
    expect(shortRes.matrix[1][1]).toBe(false);
    expect(shortRes.matrix[3][3]).toBe(true);
    // Zamanlama çizgisi (satır 6)
    expect(shortRes.matrix[6][8]).toBe(true);
    expect(shortRes.matrix[6][9]).toBe(false);
    // Zorunlu karanlık modül (4*V + 9, 8)
    expect(shortRes.matrix[4 * shortRes.version + 9][8]).toBe(true);

    // Uzun UTF-8 Türkçe içerik otomatik olarak daha yüksek QR sürümüne geçer
    const longRes = buildQrMatrix('https://bdmind.org/etkinlik?konu=Disleksi-Okuma-Çalışması-2026-Özel-Eğitim-Materyali');
    expect(longRes.version).toBeGreaterThan(shortRes.version);

    const qrSvg = generateQrSvg('https://bdmind.org/test?a=1&b=2', { size: 180, color: '#1e293b' });
    expect(qrSvg).toContain('<svg');
    expect(qrSvg).toContain('viewBox="0 0 180 180"');
    expect(qrSvg).toContain('<rect');
    expect(qrSvg).toContain('#1e293b');
    expect(qrSvg).toContain('&amp;');
  });

  it('geçersiz LaTeX formülünde ok: false döner', () => {
    const res = renderLatexToHtml('\\frac{a');
    expect(res.ok).toBe(false);
    expect(res.error).toBeDefined();
  });

  it('JSON parse ederken whiteboard.background desenini korur', () => {
    const wbTemplate = HYBRID_TEMPLATES.find((t) => t.mode === 'whiteboard');
    expect(wbTemplate).toBeDefined();
    const doc = wbTemplate!.build();
    expect(doc.whiteboard.background).toBe('dots');
    const wbCanvas = JSON.parse(doc.whiteboard.canvas.json);
    expect(wbCanvas.objects.length).toBeGreaterThanOrEqual(8);
    expect(wbCanvas.objects.every((o: Record<string, unknown>) => typeof o.hxId === 'string')).toBe(true);
    const parsed = parseHybridDocumentJson(JSON.stringify(doc));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.doc.whiteboard.background).toBe('dots');
    }
  });

  it('PDF import servisi Node ortamında veya dosya yokluğunda güvenli hata döner', async () => {
    const fakeFile = new File(['fake content'], 'test.pdf', { type: 'application/pdf' });
    const { importPdfToHybridPages } = await import(
      '../src/components/hybrid-editor/utils/pdfImportService'
    );
    const res = await importPdfToHybridPages(fakeFile);
    // Node.js veya geçersiz içerik durumunda ok false dönmeli ve çökmemeli
    expect(res.ok).toBe(false);
    expect(res.error).toBeDefined();
  });
});
