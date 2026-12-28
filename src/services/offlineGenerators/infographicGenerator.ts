import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

const INFOGRAPHIC_TITLES: Record<string, string> = {
  INFOGRAPHIC_COMPARE: 'Karşılaştırma İnfografiği',
  INFOGRAPHIC_VENN_DIAGRAM: 'Venn Şeması İnfografiği',
  INFOGRAPHIC_MIND_MAP: 'Zihin Haritası İnfografiği',
  INFOGRAPHIC_STORY_MAP: 'Hikaye Haritası İnfografiği',
  INFOGRAPHIC_CHARACTER_ANALYSIS: 'Karakter Analizi Panosu',
  INFOGRAPHIC_SYLLABLE_MAP: 'Hece Haritası İnfografiği',
  INFOGRAPHIC_VOCAB_TREE: 'Kelime Ağacı İnfografiği',
  INFOGRAPHIC_SENTENCE_BUILDER: 'Cümle Kurma Panosu',
  INFOGRAPHIC_MATH_STEPS: 'Matematik Adım İnfografiği',
  INFOGRAPHIC_NUMBER_LINE: 'Sayı Doğrusu İnfografiği',
  INFOGRAPHIC_MULTIPLICATION_MAP: 'Çarpım Tablosu Haritası',
  INFOGRAPHIC_HISTORICAL_TIMELINE: 'Tarihsel Zaman Çizelgesi',
  INFOGRAPHIC_MAP_EXPLORER: 'Harita Keşif Panosu',
  INFOGRAPHIC_BIOGRAPHY_BOARD: 'Biyografi Panosu',
  INFOGRAPHIC_GOVERNMENT_CHART: 'Yönetim & Toplum Şeması',
  INFOGRAPHIC_DYSLEXIA_READING: 'Disleksi Dostu Okuma Panosu',
  INFOGRAPHIC_DYSCALCULIA_MATH: 'Diskalkuli Dostu Matematik Panosu',
  INFOGRAPHIC_ADHD_FOCUS: 'DEHB Odak & Mikro-Görev Panosu',
  INFOGRAPHIC_EXECUTIVE_FUNCTION: 'Yürütücü İşlev Planlama Panosu',
  INFOGRAPHIC_ROUTINE_BUILDER: 'Günlük Rutin Oluşturucu',
};

export const generateOfflineInfographicActivity = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const activityKey = String(options.activityType || 'INFOGRAPHIC_COMPARE');
  const title = INFOGRAPHIC_TITLES[activityKey] || 'Görsel İnfografik Panosu';
  const difficulty = options.difficulty || 'Orta';
  const topic = (options.customParams?.topic as string) || options.topic || 'Temel Kavramlar';
  const layoutStyle = (options.customParams?.layoutStyle as string) || 'dyslexic-high-contrast';
  const count = resolveCompactCount(options, 5);
  const includeSummaryBox = options.customParams?.includeSummaryBox !== false;

  const rows = Array.from({ length: count }, (_, idx) => [
    `${idx + 1}. Düğüm / Kavram`,
    `${topic} — Alt Başlık ${idx + 1}`,
    '________________________________',
  ]);

  const blocks: Array<Record<string, unknown>> = [
    {
      type: 'header',
      content: {
        title,
        subtitle: `Konu: ${topic} · Zorluk: ${difficulty} · Stil: ${layoutStyle}`,
      },
    },
    {
      type: 'table',
      content: {
        headers: ['Sıra', 'İnfografik Bileşeni', 'Öğrenci Notu / Çıkarımı'],
        rows,
      },
    },
  ];

  if (includeSummaryBox) {
    blocks.push({
      type: 'text',
      content: {
        text: `Ana Fikir / Özet Kutusu (${topic}): ____________________________________________________________`,
      },
    });
  }

  return buildCompactWorksheet({
    title,
    instruction: `${topic} konusuna ait infografik bileşenlerini inceleyerek her bölümün özetini kendi cümlelerinizle yazın.`,
    pedagogicalNote:
      'Görsel-mekansal infografik şemalar, sözel bilgi yükünü azaltarak disleksi ve DEHB desteğine ihtiyacı olan öğrencilerin bütünü görmesini kolaylaştırır.',
    difficulty,
    targetSkills: ['Görsel Organizasyon', 'Kavram İlişkilendirme', 'Özetleme'],
    blocks,
  });
};
