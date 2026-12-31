import React from 'react';
import { blockPreview, blockTypeLabel, createBlock, findBlock } from '../../services/a4EditorService';
import {
  PAGE_TEMPLATES,
  applyPageTemplate,
  cloneBlockForLibrary,
} from '../../services/a4StudioService';
import {
  loadBlockLibrary,
  removeBlockFromLibrary,
  saveBlockToLibrary,
  type A4SavedBlock,
} from '../../services/a4DraftService';
import { useA4EditorStore } from '../../store/useA4EditorStore';
import { useToastStore } from '../../store/useToastStore';
import { MiniButton, Section } from './controls';

export type ComponentType =
  | 'header'
  | 'text'
  | 'table'
  | 'grid'
  | 'question'
  | 'logic_card'
  | 'cloze_test'
  | 'visual_clue_card'
  | 'svg_shape'
  | 'image'
  | 'match_columns'
  | 'categorical_sorting'
  | 'dual_column'
  | 'footer_validation'
  | 'neuro_marker';

export interface ComponentDefinition {
  type: ComponentType;
  label: string;
  description: string;
  icon: string;
  group: string;
  content: Record<string, unknown>;
}

/** Kütüphane grupları — sıralama panelde bu sırayla gösterilir. */
export const COMPONENT_GROUPS = [
  'Yazı & Başlık',
  'Tablo & Izgara',
  'Görsel & Şekil',
  'Soru & Değerlendirme',
  'Yapı & İpucu',
] as const;

export const COMPONENT_DEFINITIONS: ComponentDefinition[] = [
  {
    type: 'header',
    label: 'Başlık',
    icon: 'fa-heading',
    group: 'Yazı & Başlık',
    description: 'Ana veya bölüm başlığı.',
    content: { text: 'YENİ BAŞLIK' },
  },
  {
    type: 'text',
    label: 'Metin Paragrafı',
    icon: 'fa-align-left',
    group: 'Yazı & Başlık',
    description: 'Okuma veya açıklama metni.',
    content: { text: 'Buraya yeni bir metin veya hikaye ekleyebilirsiniz...' },
  },
  {
    type: 'table',
    label: 'Tablo Matrisi',
    icon: 'fa-table',
    group: 'Tablo & Izgara',
    description: 'Satır ve sütunlardan tablo.',
    content: {
      headers: ['SÜTUN 1', 'SÜTUN 2'],
      rows: [
        ['Değer 1', 'Değer 2'],
        ['Değer 3', 'Değer 4'],
      ],
    },
  },
  {
    type: 'grid',
    label: 'Kutu Izgarası',
    icon: 'fa-border-all',
    group: 'Tablo & Izgara',
    description: 'Harf veya kelime kutuları.',
    content: { cols: 4, cells: ['A', 'B', 'C', 'D'] },
  },
  {
    type: 'dual_column',
    label: 'İki Kolon',
    icon: 'fa-columns',
    group: 'Tablo & Izgara',
    description: 'Sol/sağ liste veya ızgara düzeni.',
    content: {
      left: { title: 'SOL', items: ['Birinci öğe', 'İkinci öğe', 'Üçüncü öğe'] },
      right: { title: 'SAĞ', items: ['Dördüncü öğe', 'Beşinci öğe', 'Altıncı öğe'] },
      columns: 4,
      gap: 8,
      numbering: 'number',
      divider: 'dashed',
      align: 'left',
    },
  },
  {
    type: 'image',
    label: 'Görsel',
    icon: 'fa-image',
    group: 'Görsel & Şekil',
    description: 'Çerçeveli görsel veya üretilmiş çizim.',
    content: {
      prompt: 'Disleksi dostu sade çizim',
      alt: 'Görsel',
      caption: '',
      fit: 'cover',
      height: 192,
      radius: 32,
      borderWidth: 4,
      wide: true,
    },
  },
  {
    type: 'svg_shape',
    label: 'Sembol / Şekil',
    icon: 'fa-shapes',
    group: 'Görsel & Şekil',
    description: 'Onay, yıldız, ok gibi vektör işaretler.',
    content: {
      paths: ['M18 55 L42 80 L84 24'],
      fill: false,
      strokeWidth: 3,
      size: 128,
      color: '#111827',
      alt: 'Onay işareti',
    },
  },
  {
    type: 'question',
    label: 'Çoktan Seçmeli',
    icon: 'fa-list-check',
    group: 'Soru & Değerlendirme',
    description: 'A, B, C, D seçenekli soru.',
    content: {
      text: 'Soru metni buraya gelecek...',
      options: ['Seçenek A', 'Seçenek B', 'Seçenek C', 'Seçenek D'],
      answer: 'A',
    },
  },
  {
    type: 'cloze_test',
    label: 'Boşluk Doldurma',
    icon: 'fa-pen-nib',
    group: 'Soru & Değerlendirme',
    description: 'Metin içinde [cevap] boşlukları.',
    content: { text: 'Cümlede [cevap] buraya yazılır.' },
  },
  {
    type: 'match_columns',
    label: 'Eşleştirme',
    icon: 'fa-arrows-left-right',
    group: 'Soru & Değerlendirme',
    description: 'İki kolonu çizgiyle eşleştirme.',
    content: {
      leftColumn: [{ text: 'Kavram 1' }, { text: 'Kavram 2' }, { text: 'Kavram 3' }],
      rightColumn: [{ text: 'Eşleşim 1' }, { text: 'Eşleşim 2' }, { text: 'Eşleşim 3' }],
    },
  },
  {
    type: 'categorical_sorting',
    label: 'Gruplama',
    icon: 'fa-layer-group',
    group: 'Soru & Değerlendirme',
    description: 'Öğeleri doğru kategoriye ayırma.',
    content: {
      categories: ['GRUP A', 'GRUP B'],
      items: [{ label: 'Öğe 1' }, { label: 'Öğe 2' }, { label: 'Öğe 3' }],
    },
  },
  {
    type: 'logic_card',
    label: 'Mantık Kartı',
    icon: 'fa-lightbulb',
    group: 'Yapı & İpucu',
    description: 'Çerçeveli bilgi kartı.',
    content: { text: 'ÖNEMLİ BİLGİ:', detail: 'Bunu mutlaka okuyun.', options: ['A', 'B'] },
  },
  {
    type: 'visual_clue_card',
    label: 'İpucu Kartı',
    icon: 'fa-comment-dots',
    group: 'Yapı & İpucu',
    description: 'Vurgulu klinik ipucu.',
    content: { title: 'KLİNİK İPUCU', clue: 'İpucu metni...', icon: 'fa-lightbulb' },
  },
  {
    type: 'neuro_marker',
    label: 'Nöro İşaret',
    icon: 'fa-crosshairs',
    group: 'Yapı & İpucu',
    description: 'Takip, sıçrama ve odak egzersiz işareti.',
    content: {
      neuroType: 'tracking',
      position: 'center',
      dotCount: 5,
      label: 'Gözlerinle noktaları takip et',
    },
  },
  {
    type: 'footer_validation',
    label: 'Doğrulama Şeridi',
    icon: 'fa-clipboard-check',
    group: 'Yapı & İpucu',
    description: 'Hedef değer ve öz kontrol alanı.',
    content: {
      title: 'KONTROL VE DOĞRULAMA',
      text: 'Çalışmanı tamamladıktan sonra doğrula.',
      targetValue: '3',
    },
  },
];

export const ComponentLibrary = ({
  canAddBlocks,
  afterId,
  onOpenLayers: _onOpenLayers,
  onOpenPage: _onOpenPage,
}: {
  canAddBlocks: boolean;
  afterId?: string | null;
  onOpenLayers: () => void;
  onOpenPage: () => void;
}) => {
  const addBlock = useA4EditorStore((state) => state.addCustomBlock);
  const applyMutation = useA4EditorStore((state) => state.applyMutation);
  const selectedBlockId = useA4EditorStore((state) => state.selectedBlockId);
  const bridge = useA4EditorStore((state) => state.bridge);

  /** Eklenen bileşen seçilir ve sayfada görünür alana kaydırılır. */
  const addAndReveal = (block: ReturnType<typeof createBlock>, label: string) => {
    addBlock(block, afterId ?? null);
    useA4EditorStore.getState().selectBlocks(block.id ? [block.id] : []);
    if (typeof document !== 'undefined') {
      window.setTimeout(() => {
        document
          .querySelector(`[data-block-id="${block.id}"]`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
    toast.success(`${label} eklendi.`);
  };
  const toast = useToastStore();
  const [library, setLibrary] = React.useState<A4SavedBlock[]>(() => loadBlockLibrary());

  const saveSelectionToLibrary = () => {
    if (!bridge || !selectedBlockId) {
      toast.info('Önce kütüphaneye kaydetmek istediğiniz bileşeni seçin.');
      return;
    }
    const entry = findBlock(bridge.get(), selectedBlockId);
    if (!entry) {
      toast.warning('Bileşen bulunamadı.');
      return;
    }
    const next = saveBlockToLibrary(
      cloneBlockForLibrary(entry.block),
      `${blockTypeLabel(entry.block.type)} — ${blockPreview(entry.block) || 'kopya'}`
    );
    setLibrary(next);
    toast.success('Bileşen kişisel kütüphaneye eklendi.');
  };

  return (
    <div className="space-y-3 p-3">
      {!canAddBlocks && (
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-2.5 text-[9px] leading-relaxed text-indigo-700 dark:text-indigo-300">
          <i className="fa-solid fa-wand-magic-sparkles mr-1.5 text-indigo-500"></i>
          <strong>Özel Şablon Modu:</strong> Ekleyeceğiniz bileşenler sayfa altına A4 akıllı blok katmanı olarak iliştirilir ve tüm tasarım araçlarıyla düzenlenebilir.
        </div>
      )}

      <Section
        title="Hızlı Başlangıç"
        icon="fa-bolt"
        description="Profesyonel iskeletler; seçili sayfaya bileşen olarak eklenir ve geri alınabilir."
      >
        <div className="grid grid-cols-1 gap-1.5">
          {PAGE_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => {
                let applied = false;
                applyMutation((data) => {
                  const next = applyPageTemplate(data, template.id);
                  applied = next !== data;
                  return next;
                });
                if (applied) toast.success(`${template.label} şablonu eklendi.`);
                else toast.warning('Şablon için önce sayfayı blok katmanına dönüştürün.');
              }}
              className="group flex w-full items-center gap-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] px-2.5 py-2 text-left transition-colors hover:border-[var(--accent-color)] hover:bg-[var(--surface-elevated)]"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-color)]/30 bg-[var(--accent-muted)] text-[var(--accent-color)]">
                <i className={`fa-solid ${template.icon} text-[11px]`}></i>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10px] font-black text-[var(--text-primary)]">
                  {template.label}
                </span>
                <span className="block truncate text-[9px] text-[var(--text-muted)]">
                  {template.description}
                </span>
              </span>
              <i className="fa-solid fa-plus text-[9px] text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent-color)]"></i>
            </button>
          ))}
        </div>
      </Section>

      <Section
        title="Bileşen Kütüphanesi"
        icon="fa-shapes"
        description="Yeni bileşen, seçili bloğun hemen altına eklenir; seçim yoksa sayfanın sonuna eklenir."
        action={
          <MiniButton
            icon="fa-bookmark"
            title="Seçili bileşeni kişisel kütüphaneye kaydet"
            onClick={saveSelectionToLibrary}
          />
        }
      >
        <div className="space-y-2.5">
          {COMPONENT_GROUPS.map((group) => {
            const items = COMPONENT_DEFINITIONS.filter((definition) => definition.group === group);
            if (!items.length) return null;
            return (
              <div key={group} className="space-y-1.5">
                <p className="px-0.5 text-[8px] font-black uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {group}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {items.map((definition) => (
                    <button
                      key={definition.type}
                      type="button"
                      onClick={() =>
                        addAndReveal(createBlock(definition.type, definition.content), definition.label)
                      }
                      className="group flex w-full items-center gap-2.5 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] px-2.5 py-2 text-left transition-colors hover:border-[var(--accent-color)] hover:bg-[var(--surface-elevated)]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] transition-colors group-hover:text-[var(--accent-color)]">
                        <i className={`fa-solid ${definition.icon} text-[11px]`}></i>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[10px] font-black text-[var(--text-primary)]">
                          {definition.label}
                        </span>
                        <span className="block truncate text-[9px] text-[var(--text-muted)]">
                          {definition.description}
                        </span>
                      </span>
                      <i className="fa-solid fa-plus text-[9px] text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent-color)]"></i>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <Section
        title="Kişisel Kütüphane"
        icon="fa-book-bookmark"
        description="Sık kullandığınız bileşenleri kaydedin; her etkinlikte yeniden kurmayın."
      >
        {library.length === 0 ? (
          <p className="text-[9px] leading-relaxed text-[var(--text-muted)]">
            Henüz kayıtlı bileşen yok. Bir bileşen seçip bu bölümdeki yer imi düğmesine basın.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {library.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] px-2 py-1.5"
              >
                <button
                  type="button"
                  onClick={() =>
                    addAndReveal(cloneBlockForLibrary(entry.block), 'Bileşen')
                  }
                  className="min-w-0 flex-1 text-left"
                  title="Bu bileşeni sayfaya ekle"
                >
                  <span className="block truncate text-[9px] font-black text-[var(--text-primary)]">
                    {entry.label}
                  </span>
                  <span className="block truncate text-[8px] text-[var(--text-muted)]">
                    {blockTypeLabel(entry.block.type)} • {new Date(entry.createdAt).toLocaleDateString('tr-TR')}
                  </span>
                </button>
                <MiniButton
                  icon="fa-trash-can"
                  title="Kütüphaneden sil"
                  danger
                  onClick={() => setLibrary(removeBlockFromLibrary(entry.id))}
                />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <p className="px-1 pb-2 text-[9px] leading-relaxed text-[var(--text-muted)]">
        <i className="fa-solid fa-circle-info mr-1"></i>
        Eklenen bileşenler A4 akışına girer; taşan içerik otomatik olarak yeni sayfaya akar.
        Lexend tipografisi ve disleksi dostu aralıklar korunur.
      </p>
    </div>
  );
};
