import type {
  HybridDocumentSchema,
  HybridGeneratorMeta,
  HybridGeneratorStrategy,
  HybridObjectSpec,
  HybridPage,
} from '../../components/hybrid-editor/types/editor.types';
import {
  DEFAULT_MARGINS,
  DEFAULT_VECTOR_STYLE,
  WHITEBOARD_HEIGHT,
  WHITEBOARD_WIDTH,
  readSnapshotObjects,
  writeSnapshotObjects,
} from '../../components/hybrid-editor/types/editor.types';
import {
  A4_HEIGHT,
  A4_WIDTH,
  CONTENT_WIDTH,
  PALETTE,
  PAGE_MARGIN,
  PageFlow,
  createImageSpec,
  snapshotFromObjects,
} from './layout';
import { buildGridSpecs, buildTableSpecs } from './strategies/buildFabricGrid';
import { buildCardSpecs } from './strategies/buildHybridCards';
import { buildChartSpecs, buildSvgSpecs } from './strategies/buildSvgLayer';
import { buildMazeSpecs } from './specs/buildMazeSpecs';
import { buildWordSearchSpecs } from './specs/buildWordSearchSpecs';
import { buildCrosswordSpecs } from './specs/buildCrosswordSpecs';
import { buildSyllableSpecs } from './specs/buildSyllableSpecs';
import { buildGeometrySpecs } from './specs/buildGeometrySpecs';
import { buildCutoutSpecs } from './specs/buildCutoutSpecs';
import { buildQrSpecs } from './specs/buildQrSpecs';
import { matSinavToHybridBridge } from './matSinavToHybridBridge';
import { generateMazeGrid, mazeFromMatrix } from './algorithms/maze';
import { generateWordSearch } from './algorithms/wordSearch';
import { generateCrossword } from './algorithms/crossword';
import { hashSeed } from './algorithms/turkishText';
import { buildMathVisualSpecs } from './strategies/buildMathVisuals';
import {
  createSketchDividerSpecs,
  seedFromSignature,
} from './strategies/buildSketchPrimitives';
import { renderTracingRows } from './strategies/buildTracingLayer';
import { buildWorksheetSignature } from './settingsSignature';
import { describeStrategy, resolveStrategy } from './strategyRegistry';

/**
 * Global etkinlik → Hibrit Belge & Vektör Stüdyosu dönüştürücüsü.
 *
 * `ActivityService.generate()` çıktısını (AI veya offline, tek sayfa veya çok
 * sayfa) A4 hibrit belgeye çevirir. Sayfadaki her öğe ayrı Fabric nesnesi olur:
 * öğretmen hücreyi, kartı, metni tek tek düzenleyebilir; üzerine fosforlu
 * vurgu, el çizimi, yapışkan not, KaTeX, QR kod ve çerçeve ekleyebilir.
 *
 * Kural #0: hiçbir etkinlik boş sayfa üretmez. İçerik çıkarılamazsa açıklayıcı
 * bir yönlendirme bloğu basılır.
 */

export interface HybridImportInput {
  activityType: string;
  data: unknown;
  title?: string;
  signature?: string;
  settings?: {
    compact?: boolean;
    sketch?: boolean;
    vectorLayer?: boolean;
    /** Disleksi desteği: paragrafları hecelere bölerek diz. */
    syllables?: boolean;
  } | null;
}

/**
 * Öğretmen cevap anahtarı — belgeye/draft'a **yazılmaz**, yalnız üretim
 * sonucunda döner. Böylece öğrenci nüshasına ve PDF'e cevap sızmaz.
 */
export interface HybridAnswerKeyEntry {
  pageIndex: number;
  blockType: 'maze' | 'word-search' | 'crossword' | 'geometry';
  payload: Record<string, unknown>;
}

export interface HybridImportResult {
  doc: HybridDocumentSchema;
  strategy: HybridGeneratorStrategy;
  strategies: HybridGeneratorStrategy[];
  pages: number;
  objects: number;
  sheets: number;
  signature: string;
  notes: string[];
  answerKey?: HybridAnswerKeyEntry[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

interface MatSinavPages {
  pages: unknown[];
  invalidQuestions: number;
  unsupportedGraphics: number;
}

const collectMatSinavRecords = (value: unknown, seen = new Set<object>()): Record<string, unknown>[] => {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => collectMatSinavRecords(entry, seen));
  }
  if (!isRecord(value) || seen.has(value)) return [];
  seen.add(value);

  if (Array.isArray(value.sorular)) return [value];
  return [
    ...collectMatSinavRecords(value.data, seen),
    ...collectMatSinavRecords(value.content, seen),
  ];
};

const findMatSinavInstruction = (value: unknown, seen = new Set<object>()): string | undefined => {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const instruction = findMatSinavInstruction(entry, seen);
      if (instruction) return instruction;
    }
    return undefined;
  }
  if (!isRecord(value) || seen.has(value)) return undefined;
  seen.add(value);

  for (const key of ['instruction', 'instructions', 'yönerge', 'yonerge']) {
    const text = value[key];
    if (typeof text === 'string' && text.trim()) return text.trim();
  }
  return findMatSinavInstruction(value.data, seen) ?? findMatSinavInstruction(value.content, seen);
};

const prepareMatSinavPages = (data: unknown): MatSinavPages => {
  const exams = collectMatSinavRecords(data);
  const instruction =
    findMatSinavInstruction(data) ?? 'Soruları dikkatlice okuyup çözünüz.';
  let invalidQuestions = 0;
  let unsupportedGraphics = 0;
  const pages: unknown[] = [];

  exams.forEach((exam) => {
    const examTitle =
      typeof exam.baslik === 'string' && exam.baslik.trim()
        ? exam.baslik.trim()
        : 'Matematik Sınavı';
    const questions = exam.sorular;
    if (!Array.isArray(questions)) return;

    questions.forEach((question, index) => {
      const converted = matSinavToHybridBridge(question);
      if (!converted) {
        invalidQuestions += 1;
        return;
      }

      if (isRecord(question) && question.grafik_verisi !== undefined && !converted.grafik) {
        unsupportedGraphics += 1;
      }

      pages.push({
        title: `${examTitle} — Soru ${index + 1}`,
        instruction,
        items: [
          {
            text: converted.baslik,
            ...(converted.secenekler ? { options: converted.secenekler } : {}),
          },
        ],
        ...(converted.grafik ? { grafik: converted.grafik } : {}),
      });
    });
  });

  return { pages, invalidQuestions, unsupportedGraphics };
};

/** Etkinlik verisini sayfa listesine açar (SheetRenderer ile aynı sarmal çözümü). */
export const toPageList = (data: unknown): unknown[] => {
  if (data === null || data === undefined) return [{}];
  if (Array.isArray(data)) {
    const pages = data.filter((entry) => entry !== null && entry !== undefined);
    return pages.length ? pages : [{}];
  }
  if (isRecord(data)) {
    if (Array.isArray(data.data) && data.data.length) return data.data;
    if (isRecord(data.data)) return [data.data];
  }
  return [data];
};

const shuffledByHash = (values: string[]): string[] =>
  [...values].sort((a, b) => {
    const left = buildWorksheetSignature({ activityType: a, title: a });
    const right = buildWorksheetSignature({ activityType: b, title: b });
    return left.localeCompare(right);
  });

const EMPTY_PAGE_NOTICE =
  'Bu etkinlik için düzenlenebilir içerik bulunamadı. Aşağıya kendi yönergenizi yazabilir, ' +
  'şekil ve not ekleyebilirsiniz. Soldaki ayarlardan "Yeniden Üret" ile yeni içerik isteyebilirsiniz.';

export const buildHybridDocument = (input: HybridImportInput): HybridImportResult => {
  const signature =
    input.signature ??
    buildWorksheetSignature({
      activityType: input.activityType,
      data: input.data,
      title: input.title,
      settings: input.settings ?? null,
    });

  const matSinav = input.activityType.toLocaleUpperCase('tr-TR') === 'MAT_SINAV'
    ? prepareMatSinavPages(input.data)
    : null;
  const pagesInput = matSinav?.pages.length ? matSinav.pages : toPageList(input.data);
  const strategies: HybridGeneratorStrategy[] = [];
  const notes: string[] = [];
  if (matSinav?.invalidQuestions) {
    notes.push(`Matematik sınavı: ${matSinav.invalidQuestions} soru okunabilir soru verisi içermediği için atlandı.`);
  }
  if (matSinav?.unsupportedGraphics) {
    notes.push(
      `Matematik sınavı: ${matSinav.unsupportedGraphics} grafik desteklenen sayısal grafik türlerinden olmadığı için çizilmedi.`
    );
  }
  const answerKey: HybridAnswerKeyEntry[] = [];
  const flow = new PageFlow(
    { activityType: input.activityType, signature },
    input.settings?.compact === true
  );

  pagesInput.forEach((pageInput, index) => {
    // Birebir görünüm: sayfa yapısı korunur, jeneratör içeriği üretilmez
    // (gerçek sayfalar `generator-bg` raster katmanı olarak eklenir).
    if (input.settings?.vectorLayer === false) {
      flow.newPage();
      return;
    }
    if (index > 0) flow.newPage();
    const { strategy, sheet } = resolveStrategy(input.activityType, pageInput);
    strategies.push(strategy);

    const title = sheet.title || input.title || 'Hibrit Çalışma';
    flow.heading(title, index > 0 ? { badge: `Sayfa ${index + 1}` } : {});
    flow.text(describeStrategy(strategy), {
      fontSize: 8.5,
      fill: PALETTE.accent,
      bold: true,
      gapAfter: 8,
      kind: 'strategy-badge',
    });

    if (sheet.instruction) {
      flow.text(sheet.instruction, {
        fontSize: 11.5,
        fill: PALETTE.muted,
        lineHeight: 1.5,
        gapAfter: 10,
        kind: 'instruction',
      });
    }

    if (input.settings?.sketch === true) {
      const dividerTop = flow.y + 4;
      flow.addObjects(
        createSketchDividerSpecs({
          id: flow.nextId('sketch-divider'),
          left: PAGE_MARGIN.left,
          top: dividerTop,
          width: CONTENT_WIDTH,
          seed: seedFromSignature(signature, flow.page + 1),
          meta: flow.generatorMeta,
        }),
        12
      );
      flow.spacer(4);
    }

    // ---- v2 algoritmik üreticiler (headless) ----
    sheet.mazes.forEach((source, index) => {
      try {
        const seed = source.seed ?? hashSeed(`${signature}:maze:${index}`);
        const maze = source.matrix
          ? mazeFromMatrix(source.matrix, seed, source.algorithm ?? 'eller')
          : generateMazeGrid({ cols: source.cols, rows: source.rows, algorithm: source.algorithm, seed });
        if (!maze) {
          notes.push(`Labirent ${index + 1}: matris geçersiz, blok atlandı.`);
          return;
        }
        buildMazeSpecs(flow, maze, { caption: source.caption ?? 'Labirent — Başlangıçtan hedefe ulaş' });
        answerKey.push({
          pageIndex: flow.page,
          blockType: 'maze',
          payload: { start: maze.start, goal: maze.goal, solution: maze.solution, seed },
        });
        notes.push(`Labirent ${index + 1}: ${maze.cols}×${maze.rows} matris, tek path duvarlar.`);
      } catch (error) {
        notes.push(`Labirent ${index + 1} üretilemedi: ${error instanceof Error ? error.message : 'bilinmeyen hata'}`);
      }
    });

    sheet.wordSearchSources.forEach((source, index) => {
      try {
        const seed = source.seed ?? hashSeed(`${signature}:wordsearch:${index}`);
        const puzzle = generateWordSearch({
          words: source.words,
          cols: source.cols,
          rows: source.rows,
          seed,
        });
        buildWordSearchSpecs(flow, puzzle, { caption: source.caption ?? 'Kelime Avı' });
        answerKey.push({
          pageIndex: flow.page,
          blockType: 'word-search',
          payload: { placements: puzzle.placements, unplaced: puzzle.unplaced, seed },
        });
        notes.push(
          `Kelime avı ${index + 1}: ${puzzle.placements.length}/${source.words.length} kelime yerleşti.`
        );
      } catch (error) {
        notes.push(`Kelime avı ${index + 1} üretilemedi: ${error instanceof Error ? error.message : 'bilinmeyen hata'}`);
      }
    });

    sheet.crosswordSources.forEach((source, index) => {
      try {
        const seed = source.seed ?? hashSeed(`${signature}:crossword:${index}`);
        const puzzle = generateCrossword(source.entries, seed);
        buildCrosswordSpecs(flow, puzzle, { caption: source.caption ?? 'Çengel Bulmaca' });
        answerKey.push({
          pageIndex: flow.page,
          blockType: 'crossword',
          payload: { placements: puzzle.placements, unplaced: puzzle.unplaced },
        });
        notes.push(
          `Çengel bulmaca ${index + 1}: ${puzzle.placements.length} yerleşim, ${puzzle.unplaced.length} yerleşemeyen.`
        );
      } catch (error) {
        notes.push(`Çengel bulmaca ${index + 1} üretilemedi: ${error instanceof Error ? error.message : 'bilinmeyen hata'}`);
      }
    });

    // Ayar açık olsun ya da olmasın: veride açık `syllableText` varsa heceleme
    // uygulanır; aksi halde ayar paragrafları böler.
    const syllableMode = input.settings?.syllables === true || sheet.syllableTexts.length > 0;
    const syllableTexts = sheet.syllableTexts.length ? sheet.syllableTexts : syllableMode ? sheet.paragraphs : [];
    if (syllableMode && syllableTexts.length) {
      syllableTexts.forEach((text) =>
        buildSyllableSpecs(flow, { text, colorize: true, caption: 'Heceleyerek Oku' })
      );
      notes.push(`${syllableTexts.length} metin hecelere bölünerek renklendirildi.`);
    }

    sheet.geometryTasks.forEach((task, index) => {
      try {
        const result = buildGeometrySpecs(flow, task);
        answerKey.push({
          pageIndex: flow.page,
          blockType: 'geometry',
          payload: { correctOption: task.correctOption ?? result.correctOption },
        });
        notes.push(`Geometri ${index + 1}: ${task.operation} işlemi vektörel path olarak üretildi.`);
      } catch (error) {
        notes.push(`Geometri ${index + 1} üretilemedi: ${error instanceof Error ? error.message : 'bilinmeyen hata'}`);
      }
    });

    sheet.cutoutSources.forEach((source, sourceIndex) => {
      if (source.invalidItems > 0) {
        notes.push(
          `Kes-yapıştır ${sourceIndex + 1}: ${source.invalidItems} geçersiz veya yinelenen parça atlandı.`
        );
      }

      if (source.items.length === 0) {
        if (source.invalidItems === 0) {
          notes.push(`Kes-yapıştır ${sourceIndex + 1}: parça bulunamadı.`);
        }
        return;
      }

      try {
        const result = buildCutoutSpecs(flow, source.items, { caption: source.caption });
        if (result.overflow.length > 0) {
          notes.push(
            `Kes-yapıştır ${sourceIndex + 1}: sayfaya sığmayan parçalar atlandı: ${result.overflow.join(', ')}.`
          );
        } else {
          notes.push(`Kes-yapıştır ${sourceIndex + 1}: ${source.items.length} parça vektörel olarak eklendi.`);
        }
      } catch (error) {
        notes.push(
          `Kes-yapıştır ${sourceIndex + 1} üretilemedi: ${error instanceof Error ? error.message : 'bilinmeyen hata'}`
        );
      }
    });

    sheet.qrCodes.forEach((qr, index) => {
      try {
        buildQrSpecs(flow, { value: qr.value, label: qr.label, size: qr.size });
        notes.push(`QR ${index + 1}: tek path vektörel kod üretildi.`);
      } catch (error) {
        notes.push(`QR ${index + 1} üretilemedi: ${error instanceof Error ? error.message : 'bilinmeyen hata'}`);
      }
    });

    if (sheet.tracingItems.length > 0) {
      renderTracingRows(flow, sheet.tracingItems, {
        caption: 'Noktalı Yazı — Harf ve Kelime İzleme',
      });
      notes.push(
        `${sheet.tracingItems.length} izleme satırı gerçek glif yolu ve 4 çizgili kılavuzla üretildi.`
      );
    }

    sheet.mathVisuals.forEach((visual) => buildMathVisualSpecs(flow, visual));
    if (sheet.mathVisuals.length > 0) {
      notes.push(`${sheet.mathVisuals.length} matematik görseli vektör şekillerle üretildi.`);
    }

    if (!syllableMode) {
      sheet.paragraphs.forEach((paragraph) => {
        flow.text(paragraph, {
          fontSize: 13,
          fill: PALETTE.body,
          lineHeight: 1.62,
          gapAfter: 10,
          kind: 'paragraph',
        });
      });
    }

    sheet.charts.forEach((chart) => buildChartSpecs(flow, chart));

    sheet.svgs.forEach((svg) => buildSvgSpecs(flow, svg));

    sheet.images.forEach((image) => {
      const width = Math.round(CONTENT_WIDTH * 0.62);
      const height = 240;
      flow.ensure(height + 24);
      flow.addObjects(
        [
          createImageSpec(flow.nextId('image'), {
            src: image.src,
            left: PAGE_MARGIN.left + Math.round((CONTENT_WIDTH - width) / 2),
            top: flow.y,
            width,
            height,
            meta: { ...flow.generatorMeta, sourceField: 'image' },
            kind: 'image',
          }),
        ],
        height
      );
      flow.spacer(12);
      if (image.caption) {
        flow.text(image.caption, { fontSize: 9.5, align: 'center', fill: PALETTE.muted, gapAfter: 8 });
      }
    });

    if (sheet.tables.length) {
      sheet.tables.forEach((table) => buildTableSpecs(flow, table));
    }

    if (sheet.grids.length) {
      sheet.grids.forEach((grid) =>
        buildGridSpecs(flow, {
          rows: grid.rows,
          cols: grid.cols,
          cells: grid.cells,
          caption: grid.caption,
        })
      );
    }

    if (sheet.items.length && sheet.tracingItems.length === 0) {
      const pairHints = sheet.items
        .map((item) => item.hint)
        .filter((hint): hint is string => typeof hint === 'string' && hint.trim().length > 0);

      buildCardSpecs(
        flow,
        sheet.items.map((item) => ({
          prompt: item.text,
          options: item.options,
          lines: item.options?.length || item.hint ? 0 : 1,
          label: item.label,
        }))
      );

      if (pairHints.length > 1) {
        flow.text('Seçenek Havuzu (eşleştir)', {
          fontSize: 10,
          bold: true,
          fill: PALETTE.muted,
          gapAfter: 4,
          kind: 'pool-heading',
        });
        flow.text(shuffledByHash(pairHints).join('   •   '), {
          fontSize: 11.5,
          fill: PALETTE.body,
          gapAfter: 10,
          kind: 'pool',
        });
      }
      notes.push(`${sheet.items.length} madde karta dönüştürüldü.`);
    }

    if (sheet.pedagogicalNote) {
      /*
       * Öğretmen notu tuvale YAZILMAZ: öğrenci nüshasına ve PDF çıktısına
       * cevap/pedagojik gerekçe sızmasın. Stüdyo başlığında "Öğretmen notu"
       * panelinde gösterilir (ekran only, no-print).
       */
      notes.push(`Öğretmen notu: ${sheet.pedagogicalNote}`);
    }
  });

  // Birebir modda sayfalar raster arka planla doldurulur; açıklayıcı blok basılmaz.
  if (flow.isEmpty && input.settings?.vectorLayer !== false) {
    flow.heading(input.title ?? 'Hibrit Çalışma');
    flow.text(EMPTY_PAGE_NOTICE, { fontSize: 12, lineHeight: 1.6, gapAfter: 8 });
  }

  const pages: HybridPage[] = flow.pages
    .filter((objects, index) => objects.length > 0 || index === 0)
    .map((objects, index) => ({
      id: `page_${signature}_${index + 1}`,
      name: `Sayfa ${index + 1}`,
      margins: { ...DEFAULT_MARGINS },
      doc: null,
      canvas: snapshotFromObjects(objects),
    }));

  const safePages: HybridPage[] = pages.length
    ? pages
    : [
        {
          id: `page_${signature}_1`,
          name: 'Sayfa 1',
          margins: { ...DEFAULT_MARGINS },
          doc: null,
          canvas: snapshotFromObjects([]),
        },
      ];

  // Birebir modda her girdi sayfası için boş bir A4 sayfası gerekir.
  if (input.settings?.vectorLayer === false) {
    const emptyPages: HybridPage[] = pagesInput.map((_, index) => ({
      id: `page_${signature}_${index + 1}`,
      name: `Sayfa ${index + 1}`,
      margins: { ...DEFAULT_MARGINS },
      doc: null,
      canvas: snapshotFromObjects([]),
    }));
    safePages.splice(0, safePages.length, ...emptyPages);
  }

  const strategy: HybridGeneratorStrategy =
    input.settings?.vectorLayer === false ? 'raster' : (strategies[0] ?? 'cards');
  const doc: HybridDocumentSchema = {
    schemaVersion: 2,
    id: `doc_${signature}`,
    title: input.title ?? 'Hibrit Çalışma',
    mode: 'document',
    activePageId: safePages[0].id,
    pages: safePages,
    whiteboard: {
      canvas: {
        json: JSON.stringify({ version: '6.0.0', objects: [] }),
        width: WHITEBOARD_WIDTH,
        height: WHITEBOARD_HEIGHT,
        zoom: 1,
      },
      background: 'dots',
    },
    vectorStyle: { ...DEFAULT_VECTOR_STYLE },
    updatedAt: new Date().toISOString(),
    generatorSource: {
      activityType: input.activityType,
      signature,
      strategy,
      updatedAt: new Date().toISOString(),
    },
  };

  return {
    doc,
    strategy,
    strategies,
    pages: safePages.length,
    objects: input.settings?.vectorLayer === false ? 0 : flow.objectCount,
    sheets: pagesInput.length,
    signature,
    notes,
    ...(answerKey.length ? { answerKey } : {}),
  };
};

/**
 * Raster arka plan nesnelerini belgeye en alt katman olarak yerleştirir.
 * Legacy şablon sadakati isteyen kullanıcı için "Raster arka plan" düğmesi
 * bu yolu kullanır; vektör katmanı üstte kalır.
 */
export const attachBackgroundSpecs = (
  doc: HybridDocumentSchema,
  specs: HybridObjectSpec[]
): HybridDocumentSchema => {
  if (!specs.length) return doc;
  const pages = doc.pages.map((page, index) => {
    const background = specs[index] ?? (index === 0 ? specs[0] : undefined);
    if (!background) return page;
    const parsed = JSON.parse(page.canvas.json) as { objects?: unknown[] };
    const objects = Array.isArray(parsed.objects) ? parsed.objects : [];
    const withoutBackground = objects.filter((object) => {
      const record = object as { hxOrigin?: string } | null;
      return record?.hxOrigin !== 'generator-bg';
    });
    return {
      ...page,
      canvas: {
        ...page.canvas,
        json: JSON.stringify({
          version: '6.0.0',
          objects: [
            // Arka plan her zaman seçilemez olmalı; tıklama vektör katmanına geçsin.
            { ...background, selectable: false, evented: false },
            ...withoutBackground,
          ],
        }),
      },
    };
  });
  return { ...doc, pages, updatedAt: new Date().toISOString() };
};

/** Raster arka planları belgeden çıkarır (vektör moduna geçişte). */
export const detachBackgroundSpecs = (
  doc: HybridDocumentSchema
): HybridDocumentSchema => ({
  ...doc,
  pages: doc.pages.map((page) => {
    const objects = readSnapshotObjects(page.canvas.json).filter(
      (object) => object.hxOrigin !== 'generator-bg'
    );
    return { ...page, canvas: { ...page.canvas, json: writeSnapshotObjects(objects) } };
  }),
  updatedAt: new Date().toISOString(),
});

/**
 * Jeneratör katmanını belgeden temizler (birebir moda geçişte).
 * Kullanıcı ve raster arka plan katmanları korunur.
 */
export const stripGeneratorObjects = (
  doc: HybridDocumentSchema
): HybridDocumentSchema => ({
  ...doc,
  pages: doc.pages.map((page) => {
    const objects = readSnapshotObjects(page.canvas.json).filter(
      (object) => object.hxOrigin !== 'generator'
    );
    return { ...page, canvas: { ...page.canvas, json: writeSnapshotObjects(objects) } };
  }),
  updatedAt: new Date().toISOString(),
});

/** Jeneratör meta yardımcısı (dışa aktarım ve testler için). */
export const generatorMetaOf = (
  activityType: string,
  signature: string,
  extra: Partial<HybridGeneratorMeta> = {}
): HybridGeneratorMeta => ({ activityType, signature, ...extra });

export const A4_PAGE = { width: A4_WIDTH, height: A4_HEIGHT } as const;
