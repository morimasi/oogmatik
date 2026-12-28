import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export interface CompareCriterionRow {
  criterion: string;
  valueA: string;
  valueB: string;
  hint?: string;
}

export interface InfographicComparePayload {
  conceptA: string;
  conceptB: string;
  iconA: string;
  iconB: string;
  workMode: 'guided' | 'blank' | 'filled';
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeSimDiff: boolean;
  includeSummaryBox: boolean;
  includeSelfEval: boolean;
  rows: CompareCriterionRow[];
  sharedTraits: string[];
  keyDifference: string;
}

interface ComparePreset {
  conceptA: string;
  conceptB: string;
  iconA: string;
  iconB: string;
  criteria: CompareCriterionRow[];
  sharedTraits: string[];
  keyDifference: string;
}

const COMPARE_PRESETS: Record<string, ComparePreset> = {
  'kedi-kopek': {
    conceptA: 'Kedi',
    conceptB: 'Köpek',
    iconA: '🐱',
    iconB: '🐶',
    criteria: [
      { criterion: 'Ses Çıkarma', valueA: 'Miyavlar', valueB: 'Havlar' },
      { criterion: 'Yaşam Tarzı', valueA: 'Bağımsız ve sessizdir', valueB: 'Sosyal ve sürüye bağlıdır' },
      { criterion: 'Bakım İhtiyacı', valueA: 'Kendini yalayarak temizler', valueB: 'Düzenli yürüyüş ve oyun ister' },
      { criterion: 'Tırmanma Becerisi', valueA: 'Yüksek yerlere kolay tırmanır', valueB: 'Genellikle yerde hareket eder' },
      { criterion: 'Duyu Gücü', valueA: 'Karanlıkta çok iyi görür', valueB: 'Koku alma duyusu çok güçlüdür' },
      { criterion: 'Uyku Süresi', valueA: 'Günde 12–16 saat uyur', valueB: 'Günde 10–12 saat uyur' },
      { criterion: 'İnsanla İlişkisi', valueA: 'Evde sessiz eşlikçidir', valueB: 'Rehberlik ve koruma yapabilir' },
    ],
    sharedTraits: ['Memeli ve sıcak kanlıdırlar', 'Evcil hayvan olarak beslenebilirler', 'Dört ayakları ve kuyrukları vardır'],
    keyDifference: 'Kediler daha bağımsız yaşarken köpekler daha sosyal ve yönlendirmeye yatkındır.',
  },
  'kare-dikdortgen': {
    conceptA: 'Kare',
    conceptB: 'Dikdörtgen',
    iconA: '🟪',
    iconB: '🟦',
    criteria: [
      { criterion: 'Kenar Sayısı', valueA: '4 kenarı vardır', valueB: '4 kenarı vardır' },
      { criterion: 'Kenar Uzunlukları', valueA: 'Tüm kenarları eşittir', valueB: 'Karşılıklı kenarları eşittir' },
      { criterion: 'Köşe ve Açı', valueA: '4 dik açısı (90°) vardır', valueB: '4 dik açısı (90°) vardır' },
      { criterion: 'Çevre Formülü', valueA: '4 × bir kenar (4a)', valueB: '2 × (kısa + uzun kenar)' },
      { criterion: 'Alan Formülü', valueA: 'kenar × kenar (a²)', valueB: 'kısa kenar × uzun kenar' },
      { criterion: 'Simetri Ekseni', valueA: '4 simetri ekseni vardır', valueB: '2 simetri ekseni vardır' },
      { criterion: 'Günlük Hayat Örneği', valueA: 'Satranç tahtası karesi', valueB: 'Kitap kapağı, kapı' },
    ],
    sharedTraits: ['İkisi de dörtgendir', 'İç açıları toplamı 360° dir', 'Tüm açıları 90° dik açıdır'],
    keyDifference: 'Karenin 4 kenarı da birbirine eşittir; dikdörtgenin ise yalnızca karşılıklı kenarları eşittir.',
  },
  'siir-hikaye': {
    conceptA: 'Şiir',
    conceptB: 'Hikaye',
    iconA: '🎵',
    iconB: '📖',
    criteria: [
      { criterion: 'Yazım Biçimi', valueA: 'Dizeler ve kıtalar hâlinde yazılır', valueB: 'Paragraflar hâlinde düzyazı olarak yazılır' },
      { criterion: 'Temel Amaç', valueA: 'Duygu ve hayal uyandırmak', valueB: 'Bir olayı başı-sonu ile anlatmak' },
      { criterion: 'Ahenk ve Ritim', valueA: 'Kafiye, ölçü ve ses uyumu önemlidir', valueB: 'Olay örgüsü ve akıcılık önemlidir' },
      { criterion: 'Karakter & Mekân', valueA: 'Zorunlu değildir, semboliktir', valueB: 'Kahraman, yer ve zaman vardır' },
      { criterion: 'Uzunluk', valueA: 'Genellikle kısa ve yoğundur', valueB: 'Olayın akışına göre daha uzundur' },
      { criterion: 'Okuma Hızı', valueA: 'Tonlamalı ve duraklı okunur', valueB: 'Anlama odaklı akıcı okunur' },
      { criterion: 'Bölüm Adları', valueA: 'Mısra (dize), dörtlük, bent', valueB: 'Serim, düğüm, çözüm' },
    ],
    sharedTraits: ['İkisi de edebi metin türüdür', 'İkisinin de bir başlığı ve ana teması vardır', 'Duygu ve düşünce aktarırlar'],
    keyDifference: 'Şiir duyguları dizelerle ve ritimle aktarırken, hikaye bir olayı paragraflarla anlatır.',
  },
  'gunes-ay': {
    conceptA: 'Güneş',
    conceptB: 'Ay',
    iconA: '☀️',
    iconB: '🌙',
    criteria: [
      { criterion: 'Gök Cismi Türü', valueA: 'Orta büyüklükte bir yıldızdır', valueB: 'Dünya’nın doğal uydusudur' },
      { criterion: 'Işık Kaynağı', valueA: 'Kendi ışığını ve ısısını üretir', valueB: 'Güneş’ten aldığı ışığı yansıtır' },
      { criterion: 'Büyüklük', valueA: 'Dünya’dan çok çok büyüktür', valueB: 'Dünya’dan yaklaşık 4 kat küçüktür' },
      { criterion: 'Yüzey Sıcaklığı', valueA: 'Aşırı sıcaktır (yaklaşık 5500°C)', valueB: 'Gündüz sıcak, gece dondurucudur' },
      { criterion: 'Görünme Zamanı', valueA: 'Gündüz gökyüzünde görünür', valueB: 'Çoğunlukla gece (bazen gündüz)' },
      { criterion: 'Biçim Değişimi', valueA: 'Daima küre biçiminde görünür', valueB: 'Evreleri (hilal, dolunay vb.) vardır' },
      { criterion: 'Dünya’ya Etkisi', valueA: 'Yaşam için ısı ve ışık sağlar', valueB: 'Gelgit olaylarına ve gece aydınlığına etki eder' },
    ],
    sharedTraits: ['İkisi de küre şeklindedir', 'İkisi de gökyüzünde gözlemlenir', 'Kendi eksenleri etrafında dönerler'],
    keyDifference: 'Güneş kendi ışığını üreten bir yıldızdır; Ay ise Güneş’in ışığını yansıtan bir uydudur.',
  },
  'yaz-kis': {
    conceptA: 'Yaz',
    conceptB: 'Kış',
    iconA: '🏖️',
    iconB: '❄️',
    criteria: [
      { criterion: 'Hava Sıcaklığı', valueA: 'Yüksek ve sıcak geçer', valueB: 'Düşük ve soğuk geçer' },
      { criterion: 'Yağış Türü', valueA: 'Genellikle güneşli, az yağmurlu', valueB: 'Kar, yağmur ve dolu görülür' },
      { criterion: 'Kıyafet Seçimi', valueA: 'İnce, açık renkli ve kısa kollu', valueB: 'Kalın mont, bere, atkı ve eldiven' },
      { criterion: 'Gün-Gece Süresi', valueA: 'Gündüzler uzun, geceler kısadır', valueB: 'Geceler uzun, gündüzler kısadır' },
      { criterion: 'Doğa Görünümü', valueA: 'Ağaçlar yeşil ve meyvelidir', valueB: 'Birçok ağaç yaprağını döker' },
      { criterion: 'Aylar (Kuzey Yarımküre)', valueA: 'Haziran, Temmuz, Ağustos', valueB: 'Aralık, Ocak, Şubat' },
      { criterion: 'Aktiviteler', valueA: 'Yüzme, piknik, açık hava oyunları', valueB: 'Kardan adam, kayak, kitap okuma' },
    ],
    sharedTraits: ['İkisi de yılın 4 mevsiminden biridir', 'İkisi de yaklaşık 3 ay sürer', 'Dünya’nın Güneş etrafındaki hareketiyle oluşur'],
    keyDifference: 'Yaz mevsiminde güneş ışınları daha dik gelir ve hava ısınır; kışta daha eğik gelir ve hava soğur.',
  },
  'koy-sehir': {
    conceptA: 'Köy',
    conceptB: 'Şehir',
    iconA: '🌾',
    iconB: '🏙️',
    criteria: [
      { criterion: 'Nüfus Yoğunluğu', valueA: 'Az nüfuslu ve sakindir', valueB: 'Kalabalık ve hareketlidir' },
      { criterion: 'Yapılaşma', valueA: 'Az katlı, bahçeli evler yaygındır', valueB: 'Çok katlı apartman ve plazalar vardır' },
      { criterion: 'Geçim Kaynakları', valueA: 'Tarım ve hayvancılık öndedir', valueB: 'Sanayi, ticaret ve hizmet sektörü öndedir' },
      { criterion: 'Ulaşım', valueA: 'Trafik azdır, yürüyüş kolaydır', valueB: 'Otobüs, metro ve yoğun trafik vardır' },
      { criterion: 'Doğa & Hava', valueA: 'Geniş yeşil alan ve temiz hava', valueB: 'Daha az yeşil alan ve yüksek ses düzeyi' },
      { criterion: 'Eğitim & Sağlık', valueA: 'Daha küçük okul ve sağlık ocağı', valueB: 'Büyük hastane, üniversite ve müzeler' },
      { criterion: 'Komşuluk İlişkisi', valueA: 'Herkes birbirini yakından tanır', valueB: 'İlişkiler daha bireysel olabilir' },
    ],
    sharedTraits: ['İkisi de insanların yaşadığı yerleşim yeridir', 'İkisinde de okul, yol ve yönetim vardır', 'İnsanlar ihtiyaçlarını karşılar'],
    keyDifference: 'Köylerde doğa ve tarım öne çıkarken, şehirlerde kalabalık nüfus ve çok çeşitli hizmetler bulunur.',
  },
};

export const generateOfflineInfographicCompare = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetKey = String(cp.presetPair || 'kedi-kopek');
  const preset = COMPARE_PRESETS[presetKey] || COMPARE_PRESETS['kedi-kopek'];

  const conceptA = String(cp.conceptA || '').trim() || preset.conceptA;
  const conceptB = String(cp.conceptB || '').trim() || preset.conceptB;
  const workMode: InfographicComparePayload['workMode'] =
    cp.workMode === 'blank' ? 'blank' : cp.workMode === 'filled' ? 'filled' : 'guided';
  const layoutStyle: InfographicComparePayload['layoutStyle'] =
    cp.layoutStyle === 'modern'
      ? 'modern'
      : cp.layoutStyle === 'minimal'
      ? 'minimal'
      : 'dyslexic-high-contrast';
  const count = Math.min(Math.max(resolveCompactCount(options, 5), 3), 7);
  const includeSimDiff = cp.includeSimDiff !== undefined ? Boolean(cp.includeSimDiff) : true;
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const isCustomPair = Boolean(String(cp.conceptA || '').trim() || String(cp.conceptB || '').trim());
  const rows: CompareCriterionRow[] = preset.criteria.slice(0, count).map((row, idx) => {
    if (isCustomPair) {
      return {
        criterion: `${idx + 1}. Özellik / Ölçüt`,
        valueA: '',
        valueB: '',
      };
    }
    if (workMode === 'blank') {
      return { criterion: row.criterion, valueA: '', valueB: '' };
    }
    if (workMode === 'filled') {
      return { criterion: row.criterion, valueA: row.valueA, valueB: row.valueB };
    }
    // guided: alternate showing one side as model example
    return idx % 2 === 0
      ? { criterion: row.criterion, valueA: row.valueA, valueB: '' }
      : { criterion: row.criterion, valueA: '', valueB: row.valueB };
  });

  const payload: InfographicComparePayload = {
    conceptA,
    conceptB,
    iconA: isCustomPair ? '🅰️' : preset.iconA,
    iconB: isCustomPair ? '🅱️' : preset.iconB,
    workMode,
    layoutStyle,
    includeSimDiff,
    includeSummaryBox,
    includeSelfEval,
    rows,
    sharedTraits: isCustomPair ? [] : preset.sharedTraits,
    keyDifference: isCustomPair ? '' : preset.keyDifference,
  };

  const title = `Karşılaştırma İnfografiği: ${conceptA} & ${conceptB}`;
  const worksheet = buildCompactWorksheet({
    title,
    instruction: `${conceptA} ve ${conceptB} kavramlarını verilen ölçütlere göre inceleyerek boş bırakılan bölümleri kendi cümlelerinle tamamla.`,
    pedagogicalNote:
      'İki sütunlu görsel karşılaştırma tabloları, bilgileri sınıflandırmayı ve ayırt etmeyi kolaylaştırarak disleksi ve DEHB desteğine ihtiyacı olan öğrencilerin anlama derinliğini artırır.',
    difficulty,
    targetSkills: ['Karşılaştırma', 'Görsel Organizasyon', 'Analitik Düşünme'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · Stil: ${layoutStyle}` } },
      {
        type: 'table',
        content: {
          headers: ['Ölçüt', conceptA, conceptB],
          rows: rows.map((r) => [r.criterion, r.valueA || '____________', r.valueB || '____________']),
        },
      },
    ],
  });

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    infographicCompareData: InfographicComparePayload;
  };
  enriched.activityType = ActivityType.INFOGRAPHIC_COMPARE;
  enriched.infographicCompareData = payload;

  return [enriched];
};
