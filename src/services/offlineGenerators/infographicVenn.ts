import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export interface InfographicVennPayload {
  labelA: string;
  labelB: string;
  iconA: string;
  iconB: string;
  workMode: 'sort-bank' | 'blank' | 'filled';
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeWordBank: boolean;
  includeSummaryBox: boolean;
  includeSelfEval: boolean;
  onlyA: string[];
  onlyB: string[];
  both: string[];
  wordBank: string[];
}

interface VennPreset {
  labelA: string;
  labelB: string;
  iconA: string;
  iconB: string;
  onlyA: string[];
  onlyB: string[];
  both: string[];
}

const VENN_PRESETS: Record<string, VennPreset> = {
  'balik-kus': {
    labelA: 'Balık',
    labelB: 'Kuş',
    iconA: '🐟',
    iconB: '🐦',
    onlyA: ['Solungaçla solunum yapar', 'Suda yaşar', 'Yüzgeçleri vardır', 'Pullarla kaplıdır'],
    onlyB: ['Kanatları ve tüyleri vardır', 'Akciğerle solunum yapar', 'Uçarak hareket eder', 'Gagası vardır'],
    both: ['Omurgalı hayvandır', 'Yumurtayla çoğalır', 'Beslenir ve büyür', 'Gözleri vardır'],
  },
  'elma-portakal': {
    labelA: 'Elma',
    labelB: 'Portakal',
    iconA: '🍎',
    iconB: '🍊',
    onlyA: ['İnce kabuklu yenebilir', 'Kırmızı, yeşil veya sarı olur', 'İçinde küçük siyah çekirdek', 'Dilimlere ayrılmaz'],
    onlyB: ['Kalın kabuklu soyulur', 'Turuncu renktedir', 'Dilim dilim yapıdadır', 'Bol C vitamini içerir'],
    both: ['Sağlıklı bir meyvedir', 'Ağaçta yetişir', 'Suyu sıkılıp içilebilir', 'Tatlı veya ekşi olabilir'],
  },
  'cift-ucunkat': {
    labelA: 'Çift Sayılar',
    labelB: '3’ün Katları',
    iconA: '2️⃣',
    iconB: '3️⃣',
    onlyA: ['2, 4, 8', '10, 14, 16', '20, 22, 26', '2’ye tam bölünür'],
    onlyB: ['3, 9, 15', '21, 27, 33', '9, 15, 21', 'Rakamları toplamı 3’ün katı'],
    both: ['6, 12, 18', '24, 30, 36', '6’ya tam bölünür', 'Doğal sayılardır'],
  },
  'gece-gunduz': {
    labelA: 'Gece',
    labelB: 'Gündüz',
    iconA: '🌙',
    iconB: '☀️',
    onlyA: ['Yıldızlar ve Ay görünür', 'Ortam karanlıktır', 'Uyku zamanıdır', 'Hava daha serindir'],
    onlyB: ['Güneş gökyüzündedir', 'Ortam aydınlıktır', 'Okul ve oyun zamanıdır', 'Hava daha sıcaktır'],
    both: ['Günün bir bölümüdür', '12 saat civarı sürer', 'Gökyüzü izlenebilir', 'Dünya dönmeye devam eder'],
  },
  'kitap-film': {
    labelA: 'Kitap',
    labelB: 'Film',
    iconA: '📚',
    iconB: '🎬',
    onlyA: ['Sessizce okunur', 'Sayfalardan oluşur', 'Hayal gücünü çok çalıştırır', 'Kendi hızında ilerlersin'],
    onlyB: ['Ekran ve sesle izlenir', 'Müzik ve efektler vardır', 'Belirli bir sürede biter', 'Oyuncular canlandırır'],
    both: ['Bir hikaye anlatır', 'Kahramanları vardır', 'Başlığı ve konusu olur', 'Duygu uyandırır'],
  },
  'gitar-piyano': {
    labelA: 'Gitar',
    labelB: 'Piyano',
    iconA: '🎸',
    iconB: '🎹',
    onlyA: ['Telli bir çalgıdır', 'Elde taşınabilir', 'Pena veya parmakla çalınır', '6 teli vardır'],
    onlyB: ['Tuşlu bir çalgıdır', 'Çok büyüktür ve sabittir', 'Siyah-beyaz tuşları vardır', 'Pedalları bulunur'],
    both: ['Müzik aletidir', 'Notalarla çalınır', 'Akort edilmesi gerekir', 'Ritim ve melodi üretir'],
  },
};

function interleave(a: string[], b: string[], c: string[]): string[] {
  const out: string[] = [];
  const maxLen = Math.max(a.length, b.length, c.length);
  for (let i = 0; i < maxLen; i++) {
    if (b[i]) out.push(b[i]);
    if (c[i]) out.push(c[i]);
    if (a[i]) out.push(a[i]);
  }
  return out;
}

export const generateOfflineInfographicVenn = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetKey = String(cp.presetKey || 'balik-kus');
  const preset = VENN_PRESETS[presetKey] || VENN_PRESETS['balik-kus'];

  const labelA = String(cp.labelA || '').trim() || preset.labelA;
  const labelB = String(cp.labelB || '').trim() || preset.labelB;
  const workMode: InfographicVennPayload['workMode'] =
    cp.workMode === 'blank' ? 'blank' : cp.workMode === 'filled' ? 'filled' : 'sort-bank';
  const layoutStyle: InfographicVennPayload['layoutStyle'] =
    cp.layoutStyle === 'modern'
      ? 'modern'
      : cp.layoutStyle === 'minimal'
      ? 'minimal'
      : 'dyslexic-high-contrast';
  const totalCount = Math.min(Math.max(resolveCompactCount(options, 9), 6), 12);
  const perZone = Math.max(2, Math.round(totalCount / 3));

  const isCustom = Boolean(String(cp.labelA || '').trim() || String(cp.labelB || '').trim());
  const onlyA = isCustom ? [] : preset.onlyA.slice(0, perZone);
  const onlyB = isCustom ? [] : preset.onlyB.slice(0, perZone);
  const both = isCustom ? [] : preset.both.slice(0, perZone);
  const wordBank = workMode === 'sort-bank' && !isCustom ? interleave(onlyA, onlyB, both) : [];

  const includeWordBank =
    cp.includeWordBank !== undefined ? Boolean(cp.includeWordBank) && wordBank.length > 0 : wordBank.length > 0;
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const payload: InfographicVennPayload = {
    labelA,
    labelB,
    iconA: isCustom ? '🅰️' : preset.iconA,
    iconB: isCustom ? '🅱️' : preset.iconB,
    workMode,
    layoutStyle,
    includeWordBank,
    includeSummaryBox,
    includeSelfEval,
    onlyA,
    onlyB,
    both,
    wordBank,
  };

  const title = `Venn Şeması: ${labelA} & ${labelB}`;
  const worksheet = buildCompactWorksheet({
    title,
    instruction: includeWordBank
      ? `Aşağıdaki özellik kartlarını incele. Yalnızca ${labelA} için doğru olanları sol daireye, yalnızca ${labelB} için doğru olanları sağ daireye, ikisi için ortak olanları ortadaki kesişim alanına yaz.`
      : `${labelA} ve ${labelB} kavramlarının kendine özgü özelliklerini dış dairelere, ortak özelliklerini ortadaki kesişim bölgesine yaz.`,
    pedagogicalNote:
      'Venn şemaları benzerlik-farklılık ve küme mantığını görsel olarak somutlaştırarak kavram öğrenimini kalıcı hale getirir.',
    difficulty,
    targetSkills: ['Sınıflandırma', 'Küme Mantığı', 'Görsel Organizasyon'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · Stil: ${layoutStyle}` } },
      {
        type: 'table',
        content: {
          headers: [`Sadece ${labelA}`, 'Ortak Özellikler', `Sadece ${labelB}`],
          rows: [[onlyA.join(', ') || '____', both.join(', ') || '____', onlyB.join(', ') || '____']],
        },
      },
    ],
  });

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    infographicVennData: InfographicVennPayload;
  };
  enriched.activityType = ActivityType.INFOGRAPHIC_VENN_DIAGRAM;
  enriched.infographicVennData = payload;

  return [enriched];
};
