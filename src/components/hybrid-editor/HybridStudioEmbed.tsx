import React from 'react';
import { Layers, PenTool, RefreshCw, ScanLine, ShieldCheck, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useHybridStudioStore } from '../../store/useHybridStudioStore';
import { readHybridDraft, writeHybridDraft } from '../../services/hybridEditorDraftService';
import {
  attachBackgroundSpecs,
  buildHybridDocument,
} from '../../services/hybridStudio/hybridImportService';
import {
  countObjectsByOrigin,
  mergeGeneratorLayer,
} from '../../services/hybridStudio/hybridSyncService';
import { capturePagesToBackgroundSpecs } from '../../services/hybridStudio/strategies/buildRasterPage';
import { HybridEditor } from './HybridEditor';
import { parseHybridDocumentJson } from './utils/exportEngine';
import { readSnapshotObjects, type HybridDocumentSchema } from './types/editor.types';
import { preloadVectorAssets } from '../../services/hybridStudio/vectorAssetRegistry';

/**
 * Hibrit Düzenleme Modu — çalışma kâğıdının **içinde** açılan gömülü stüdyo.
 *
 * - Sol taraftaki etkinlik ayarları (`GeneratorView`) ekranda kalır; "Yeniden
 *   Üret", "Zorluğu Artır", "Soru Sayısı" değiştiğinde yeni veri buraya düşer.
 * - Yeni veri geldiğinde yalnız `hxOrigin: 'generator'` katmanı tazelenir;
 *   öğretmenin vurguları, el çizimleri, notları ve QR/KaTeX eklemeleri korunur.
 * - Belge etkinlik başına ayrı taslak yuvasına otomatik kaydedilir.
 */

export interface HybridStudioEmbedProps {
  activityType: string;
  worksheetData: unknown;
  title?: string;
  settings?: { compact?: boolean } | null;
  onClose: () => void;
}

const DRAFT_SCOPE_PREFIX = 'activity';
const AUTOSAVE_DELAY = 900;

const scopeOf = (activityType: string): string => `${DRAFT_SCOPE_PREFIX}:${activityType}`;

export const HybridStudioEmbed: React.FC<HybridStudioEmbedProps> = ({
  activityType,
  worksheetData,
  title,
  settings,
  onClose,
}) => {
  const ownerKey = useAuthStore((state) => state.user?.id ?? null);
  const reportSync = useHybridStudioStore((state) => state.reportSync);
  const sketchStyle = useHybridStudioStore((state) => state.sketchStyle);
  const setSketchStyle = useHybridStudioStore((state) => state.setSketchStyle);

  const built = React.useMemo(
    () =>
      buildHybridDocument({
        activityType,
        data: worksheetData,
        title,
        settings: { ...(settings ?? {}), sketch: sketchStyle },
      }),
    [activityType, worksheetData, title, settings, sketchStyle]
  );

  const [doc, setDoc] = React.useState<HybridDocumentSchema>(() => {
    // Aynı etkinlik için kayıtlı taslak varsa (ve aynı etkinliğe aitse) geri yükle.
    const draft = readHybridDraft(undefined, ownerKey, scopeOf(activityType));
    if (draft) {
      const parsed = parseHybridDocumentJson(draft.json);
      if (parsed.ok && parsed.doc.generatorSource?.activityType === activityType) {
        return parsed.doc;
      }
    }
    return built.doc;
  });
  const [revision, setRevision] = React.useState(0);
  const [message, setMessage] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const docRef = React.useRef(doc);
  docRef.current = doc;
  // Geri yüklenen taslak eski bir imza taşıyorsa açılışta jeneratör katmanı tazelenir.
  const signatureRef = React.useRef(doc.generatorSource?.signature ?? '');
  const persistTimerRef = React.useRef<number | null>(null);

  const counts = React.useMemo(() => countObjectsByOrigin(doc), [doc]);

  /* Artımlı senkron: tuval yeniden mount edilmeden yalnız jeneratör katmanı tazelenir. */
  const generatorSync = React.useMemo(
    () => ({
      signature: built.signature,
      pages: built.doc.pages.map((page) => readSnapshotObjects(page.canvas.json)),
    }),
    [built]
  );

  // Lexend TTF, noktalı yazı ve vektörel PDF için arka planda önbelleğe alınır.
  React.useEffect(() => {
    void preloadVectorAssets();
  }, []);

  const flushDraft = React.useCallback(
    (next: HybridDocumentSchema) => {
      const result = writeHybridDraft(
        JSON.stringify(next),
        { title: next.title },
        undefined,
        ownerKey,
        scopeOf(activityType)
      );
      if (!result.ok) setMessage(result.message);
    },
    [activityType, ownerKey]
  );

  /* Yeni üretim → yalnız jeneratör katmanını tazele. */
  React.useEffect(() => {
    if (built.signature === signatureRef.current) return;
    signatureRef.current = built.signature;
    const result = mergeGeneratorLayer(docRef.current, built.doc);
    setDoc(result.doc);
    // Sayfa sayısı korunuyorsa tuval yeniden mount edilmez; artımlı senkron
    // tek geri alma adımı bırakır ve kullanıcı eklemeleri yerinde kalır.
    if (result.doc.pages.length !== docRef.current.pages.length) {
      setRevision((value) => value + 1);
    }
    reportSync(result.stats);
    setMessage(
      `Yeni üretim uygulandı: ${result.stats.replacedGenerator} jeneratör nesnesi tazelendi, ` +
        `${result.stats.keptUser} kullanıcı eklemesi korundu.`
    );
    flushDraft(result.doc);
  }, [built, flushDraft, reportSync]);

  React.useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(() => setMessage(null), 7000);
    return () => window.clearTimeout(timer);
  }, [message]);

  React.useEffect(
    () => () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
      flushDraft(docRef.current);
    },
    [flushDraft]
  );

  const handleDocumentChange = React.useCallback(
    (next: HybridDocumentSchema) => {
      docRef.current = next;
      setDoc(next);
      if (persistTimerRef.current !== null) window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = window.setTimeout(() => {
        persistTimerRef.current = null;
        flushDraft(next);
      }, AUTOSAVE_DELAY);
    },
    [flushDraft]
  );

  const refreshGeneratorLayer = React.useCallback(() => {
    const result = mergeGeneratorLayer(docRef.current, built.doc);
    setDoc(result.doc);
    if (result.doc.pages.length !== docRef.current.pages.length) {
      setRevision((value) => value + 1);
    }
    reportSync(result.stats);
    setMessage(
      `Jeneratör katmanı yenilendi: ${result.stats.replacedGenerator} nesne değişti, ` +
        `${result.stats.keptUser} kullanıcı eklemesi korundu.`
    );
    flushDraft(result.doc);
  }, [built, flushDraft, reportSync]);

  const addRasterBackground = React.useCallback(async () => {
    setBusy(true);
    try {
      const scoped = Array.from(
        document.querySelectorAll<HTMLElement>("[data-worksheet-content='true'] .worksheet-page")
      );
      const elements = scoped.length
        ? scoped
        : Array.from(document.querySelectorAll<HTMLElement>('.worksheet-page'));
      if (!elements.length) {
        setMessage('Yakalanacak çalışma kâğıdı bulunamadı; raster arka plan eklenemedi.');
        return;
      }
      const { specs, failed } = await capturePagesToBackgroundSpecs(elements, {
        activityType,
        signature: built.signature,
        strategy: 'raster',
      });
      if (!specs.length) {
        setMessage('Raster arka plan oluşturulamadı.');
        return;
      }
      const next = attachBackgroundSpecs(docRef.current, specs);
      setDoc(next);
      setRevision((value) => value + 1);
      flushDraft(next);
      setMessage(
        failed
          ? `${specs.length} sayfa raster arka plan olarak eklendi, ${failed} sayfa atlandı.`
          : `${specs.length} sayfa raster arka plan olarak eklendi — vektör katmanı üstte düzenlenebilir.`
      );
    } finally {
      setBusy(false);
    }
  }, [activityType, built.signature, flushDraft]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)]">
      <header className="no-print flex flex-wrap items-center gap-2 border-b border-[var(--border-color)] bg-[var(--bg-paper)]/90 px-3 py-2 backdrop-blur">
        <div className="min-w-0">
          <h2 className="truncate text-[12px] font-black tracking-tight text-[var(--text-primary)]">
            Hibrit Düzenleme Modu
          </h2>
          <p className="truncate text-[8px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            {title ?? 'Çalışma kâğıdı'} · {doc.pages.length} sayfa
          </p>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-lg border border-indigo-400/40 bg-indigo-500/10 px-2 py-1 text-[8px] font-black uppercase tracking-wider text-indigo-600">
            <Layers size={10} /> Jeneratör {counts.generator}
          </span>
          <span className="flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-2 py-1 text-[8px] font-black uppercase tracking-wider text-emerald-600">
            <ShieldCheck size={10} /> Kullanıcı {counts.user}
          </span>
          {counts.background > 0 && (
            <span className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-2 py-1 text-[8px] font-black uppercase tracking-wider text-amber-600">
              Raster {counts.background}
            </span>
          )}

          <button
            type="button"
            onClick={() => setSketchStyle(!sketchStyle)}
            aria-pressed={sketchStyle}
            title="Bölüm ayırıcılarını el çizimi (roughjs) olarak üret"
            className={`flex h-7 items-center gap-1 rounded-lg border px-2 text-[8px] font-black uppercase tracking-wider transition-colors ${
              sketchStyle
                ? 'border-amber-400 bg-amber-500/15 text-amber-700'
                : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]'
            }`}
          >
            <PenTool size={10} /> El çizimi
          </button>
          <button
            type="button"
            onClick={refreshGeneratorLayer}
            title="Yalnız jeneratör katmanını yenile; kendi eklemelerin korunur"
            className="flex h-7 items-center gap-1 rounded-lg border border-[var(--border-color)] px-2 text-[8px] font-black uppercase tracking-wider text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
          >
            <RefreshCw size={10} /> Katmanı yenile
          </button>
          <button
            type="button"
            onClick={() => void addRasterBackground()}
            disabled={busy}
            title="Çalışma kâğıdını birebir görüntü olarak arkaya yerleştir"
            className="flex h-7 items-center gap-1 rounded-lg border border-[var(--border-color)] px-2 text-[8px] font-black uppercase tracking-wider text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-color)] hover:text-[var(--accent-color)] disabled:opacity-40"
          >
            <ScanLine size={10} /> {busy ? 'Yakalanıyor…' : 'Raster arka plan'}
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Hibrit düzenlemeyi kapat"
            className="flex h-7 items-center gap-1 rounded-lg border border-[var(--border-color)] px-2 text-[8px] font-black uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:border-rose-400 hover:text-rose-500"
          >
            <X size={10} /> Kapat
          </button>
        </div>
      </header>

      {message && (
        <p
          role="status"
          aria-live="polite"
          className="no-print border-b border-[var(--border-color)] bg-[var(--surface-glass)] px-3 py-1.5 text-[9px] font-bold text-[var(--text-secondary)]"
        >
          {message}
        </p>
      )}

      {built.notes.length > 0 && (
        <details className="no-print shrink-0 border-b border-[var(--border-color)] bg-[var(--bg-paper)]/70 px-3 py-1 text-[9px] font-bold text-[var(--text-muted)]">
          <summary className="cursor-pointer list-none uppercase tracking-[0.16em]">
            Öğretmen notu ve üretim özeti ({built.notes.length})
          </summary>
          <ul className="mt-1 space-y-0.5 pl-4 font-medium normal-case tracking-normal">
            {built.notes.map((note) => (
              <li key={note} className="list-disc">
                {note}
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="min-h-0 flex-1">
        <HybridEditor
          key={`${activityType}-${revision}`}
          embedded
          initialDocument={doc}
          title={doc.title}
          height="100%"
          className="h-full"
          onDocumentChange={handleDocumentChange}
          generatorSync={generatorSync}
        />
      </div>
    </div>
  );
};

export default HybridStudioEmbed;
