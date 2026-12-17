// @vitest-environment jsdom
/**
 * Regresyon: Hibrit stüdyo gömülü modda her belge değişiminde yeniden mount
 * edilmemelidir.
 *
 * HybridEditor mount olduğunda `onDocumentChange` ile mevcut belgeyi bildirir.
 * Ebeveyn bu bildirime `key` değiştirerek karşılık verirse:
 *   mount → onDocumentChange → key değişimi → unmount → mount → …
 * sonsuz döngüsü oluşur (React #185). Bu test o döngünün geri gelmesini engeller.
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HybridStudioEmbed } from '../src/components/hybrid-editor/HybridStudioEmbed';
import { useHybridStudioStore } from '../src/store/useHybridStudioStore';

const editorMounts = vi.hoisted(() => ({ count: 0 }));

vi.mock('../src/components/hybrid-editor/HybridEditor', async () => {
  const ReactModule = await import('react');
  const MockHybridEditor = (props: {
    initialDocument: unknown;
    onDocumentChange?: (document: unknown) => void;
  }) => {
    editorMounts.count += 1;
    // Döngü geri gelirse test 300 sn asılı kalmasın: hızla ve net biçimde düş.
    if (editorMounts.count > 3) {
      throw new Error('HybridEditor yeniden mount döngüsü algılandı');
    }
    ReactModule.useEffect(() => {
      props.onDocumentChange?.(props.initialDocument);
      // Yalnız mount bildirimi: gerçek HybridEditor'ın açılış davranışı.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return ReactModule.createElement('div', { 'data-testid': 'hybrid-editor-mock' });
  };
  return { HybridEditor: MockHybridEditor };
});

vi.mock('../src/services/hybridStudio/vectorAssetRegistry', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../src/services/hybridStudio/vectorAssetRegistry')>();
  return { ...actual, preloadVectorAssets: vi.fn(async () => undefined) };
});

const worksheetData = {
  title: 'Kayıp Şemsiye',
  instruction: 'Metni okuyup soruları yanıtlayın.',
  content: { paragraphs: ['Ali okula giderken şemsiyesini kaybetti.'] },
  questions: [
    {
      id: 'q1',
      questionText: 'Ali ne kaybetti?',
      answerType: 'multiple_choice',
      options: ['Şemsiye', 'Çanta'],
      answer: 'SEMSİYE',
    },
  ],
  pedagogicalNote: 'Sıralı düşünme desteklenir.',
};

describe('HybridStudioEmbed — remount döngüsü', () => {
  afterEach(() => {
    editorMounts.count = 0;
  });

  it('belge değişimi editörü yeniden mount etmez', async () => {
    useHybridStudioStore.setState({ renderMode: 'vector', sketchStyle: false });

    render(
      <HybridStudioEmbed
        activityType="FIVE_W_ONE_H"
        worksheetData={worksheetData}
        title="Kayıp Şemsiye"
        settings={{ compact: true }}
        onClose={() => undefined}
      />
    );

    await waitFor(() => expect(screen.getByTestId('hybrid-editor-mock')).toBeInTheDocument());
    // React #185 oluşsaydı test burada hata verirdi; ayrıca mount sayısı 1 kalmalı.
    await waitFor(() => expect(editorMounts.count).toBe(1));
  });
});
