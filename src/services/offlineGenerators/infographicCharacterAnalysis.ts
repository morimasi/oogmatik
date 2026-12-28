import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export interface CharacterAspect {
  key: 'appearance' | 'personality' | 'feelings' | 'actions' | 'goal' | 'relationships';
  label: string;
  icon: string;
  prompt: string;
  value: string;
  evidence: string;
  color: string;
  softBg: string;
}

export interface InfographicCharacterAnalysisPayload {
  characterName: string;
  characterIcon: string;
  sourceTitle: string;
  bioText: string;
  workMode: 'guided' | 'blank' | 'filled';
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeBioBox: boolean;
  includeEvidence: boolean;
  includeChangeBox: boolean;
  includeSelfEval: boolean;
  aspects: CharacterAspect[];
  changeStart: string;
  changeEnd: string;
  empathyQuestion: string;
}

interface CharacterPreset {
  name: string;
  icon: string;
  sourceTitle: string;
  bio: string;
  aspects: Record<CharacterAspect['key'], { value: string; evidence: string }>;
  changeStart: string;
  changeEnd: string;
  empathyQuestion: string;
}

const ASPECT_META: Array<{
  key: CharacterAspect['key'];
  label: string;
  icon: string;
  prompt: string;
  color: string;
  softBg: string;
}> = [
  { key: 'appearance', label: 'Dış Görünüş', icon: '👀', prompt: 'Nasıl görünüyor?', color: '#0284C7', softBg: '#F0F9FF' },
  { key: 'personality', label: 'Kişilik Özelliği', icon: '💎', prompt: 'Nasıl bir karaktere sahip?', color: '#7C3AED', softBg: '#F5F3FF' },
  { key: 'feelings', label: 'Duyguları', icon: '❤️', prompt: 'Olay sırasında ne hissetti?', color: '#BE123C', softBg: '#FFF1F2' },
  { key: 'actions', label: 'Önemli Davranışı', icon: '⚡', prompt: 'Ne yaptı, nasıl davrandı?', color: '#D97706', softBg: '#FFFBEB' },
  { key: 'goal', label: 'Amacı / Hedefi', icon: '🎯', prompt: 'Neyi başarmak istiyordu?', color: '#059669', softBg: '#ECFDF5' },
  { key: 'relationships', label: 'İlişkileri', icon: '🤝', prompt: 'Başkalarına nasıl davrandı?', color: '#0E7490', softBg: '#ECFEFF' },
];

const CHARACTER_PRESETS: Record<string, CharacterPreset> = {
  'kaptan-tarik': {
    name: 'Bekçi Tarık',
    icon: '🗼',
    sourceTitle: 'Deniz Feneri Bekçisi',
    bio: 'Tarık, gri sakallı, kalın yağmurluk giyen deneyimli bir deniz feneri bekçisidir. Fırtınalı gecede fener sönünce hiç paniklemeden torunu Ada ile birlikte yedek lambayı taşıyıp tamir etti. Tek amacı açık denizdeki balıkçı teknesinin güvenle limana dönmesiydi.',
    aspects: {
      appearance: { value: 'Gri sakallı, kalın yağmurluklu ve deneyimli', evidence: 'Metinde “gri sakallı, kalın yağmurluk giyen” deniyor.' },
      personality: { value: 'Sorumlu, soğukkanlı ve cesur', evidence: 'Fırtınada paniklemeden hemen çözüm üretti.' },
      feelings: { value: 'Başta tedirgin, sonunda gururlu ve rahat', evidence: 'Tekneyi korumak istedi, başardığında güven sağladı.' },
      actions: { value: 'Yedek lambayı taşıyıp feneri tamir etti', evidence: 'Torunuyla hızla tepeye tırmanıp onarım yaptı.' },
      goal: { value: 'Balıkçı teknesinin güvenle limana ulaşması', evidence: 'Tek amacının bu olduğu açıkça yazıyor.' },
      relationships: { value: 'Torunuyla uyumlu ve iş birliğine açık', evidence: 'Ada ile birlikte hareket etti.' },
    },
    changeStart: 'Fener sönünce fırtınada büyük bir sorumluluk ve endişe hissetti.',
    changeEnd: 'İş birliğiyle lambayı yakınca sakin ve huzurlu oldu.',
    empathyQuestion: 'Tarık’ın yerinde olsaydın ilk önce ne yapardın?',
  },
  'mucit-ece': {
    name: 'Mucit Ece',
    icon: '🔧',
    sourceTitle: 'Okul Atölyesi',
    bio: 'Ece, kıvırcık saçlı, sürekli yanında küçük bir not defteri taşıyan meraklı bir öğrencidir. Okul bahçesindeki kuşların susuz kaldığını görünce eski plastik şişelerden pratik bir suluk tasarladı. İlk denemesi devrildi ama vazgeçmeyip altını ağırlaştırarak yeniden yaptı.',
    aspects: {
      appearance: { value: 'Kıvırcık saçlı, not defteri taşıyan öğrenci', evidence: 'İlk cümlede dış görünüşü anlatılıyor.' },
      personality: { value: 'Meraklı, azimli ve yaratıcı', evidence: 'İlk deneme başarısız olsa da pes etmedi.' },
      feelings: { value: 'Duyarlı ve heyecanlı', evidence: 'Kuşlar için üzülüp çözüm üretmek istedi.' },
      actions: { value: 'Atık şişeden kuş suluğu tasarladı', evidence: 'Altını ağırlaştırıp yeniden denedi.' },
      goal: { value: 'Kuşların güvenle su içmesini sağlamak', evidence: 'Sorunu çözmek için tasarım yaptı.' },
      relationships: { value: 'Doğaya ve canlılara karşı şefkatli', evidence: 'Kuşları koruyup gözlemledi.' },
    },
    changeStart: 'İlk suluk devrildiğinde kısa süreli hayal kırıklığı yaşadı.',
    changeEnd: 'Düzeltme yapınca kendi buluşuyla gurur duydu.',
    empathyQuestion: 'Ece’nin vazgeçmeden tekrar denemesi bize ne öğretir?',
  },
  'cesur-can': {
    name: 'Can',
    icon: '🪁',
    sourceTitle: 'Uçurtma Yarışı',
    bio: 'Can, mavi şapkalı ve el becerisi güçlü bir çocuktur. Yarışmada uçurtmasının ipi kopunca önce çok üzüldü ama arkadaşı Selin’in yardımını kabul etti. İkisi birlikte çalışarak uçurtmayı gökyüzüne bıraktılar.',
    aspects: {
      appearance: { value: 'Mavi şapkalı, enerjik bir çocuk', evidence: 'Uçurtma yapıp yarışmaya katıldı.' },
      personality: { value: 'Üretken, paylaşımcı ve uyum sağlayan', evidence: 'Kendi uçurtmasını yaptı ve yardımı kabul etti.' },
      feelings: { value: 'Önce üzgün, sonra mutlu ve minnettar', evidence: 'İp koptu diye üzüldü, birlikte uçurunca sevindi.' },
      actions: { value: 'Selin ile uçurtmayı onarıp uçurdu', evidence: 'Takım olarak hareket ettiler.' },
      goal: { value: 'Uçurtmasını gökyüzünde başarıyla uçurmak', evidence: 'Yarışma için hazırlık yaptı.' },
      relationships: { value: 'Arkadaşına güvenen ve saygılı', evidence: 'Selin’in desteğini takdir etti.' },
    },
    changeStart: 'İp kopunca yarışı kaybettiğini düşünüp umudunu kaybetti.',
    changeEnd: 'Takım olunca kazanmaktan daha güzel bir mutluluk yaşadı.',
    empathyQuestion: 'Can yardım istemeseydi sence hikaye nasıl biterdi?',
  },
  'bilge-baykus': {
    name: 'Bilge Baykuş',
    icon: '🦉',
    sourceTitle: 'Orman Hikayesi',
    bio: 'Büyük gözlü ve kahverengi tüylü Bilge Baykuş, yaşlı meşe ağacının kovuğunda yaşar. Ormanda tartışan sincap ve kirpiyi sakince dinledi. İkisine de birbirinin ihtiyacını anlatarak fındıkları adilce paylaşmalarını sağladı.',
    aspects: {
      appearance: { value: 'Büyük gözlü, kahverengi tüylü', evidence: 'Metnin başında fiziksel özellikleri verildi.' },
      personality: { value: 'Adil, sabırlı ve bilge', evidence: 'İki tarafı da sakince dinledi.' },
      feelings: { value: 'Sakin ve barışçıl', evidence: 'Tartışmaya öfkelenmeden yaklaştı.' },
      actions: { value: 'Dinleyip adil bir çözüm önerdi', evidence: 'Fındıkları adilce paylaştırdı.' },
      goal: { value: 'Ormandaki arkadaşlığı korumak', evidence: 'Tartışmayı barışa çevirdi.' },
      relationships: { value: 'Güvenilir ve yol gösterici', evidence: 'Hayvanlar onu dinleyip anlaştılar.' },
    },
    changeStart: 'Ormandaki gürültü ve tartışma yüzünden endişelendi.',
    changeEnd: 'Barış sağlanınca huzurla ağacına döndü.',
    empathyQuestion: 'İyi bir arabulucu hangi özelliğe sahip olmalıdır?',
  },
  'yardimsever-selin': {
    name: 'Selin',
    icon: '🌟',
    sourceTitle: 'Mahalle Gönüllüsü',
    bio: 'Selin, güler yüzlü ve düzenli bir öğrencidir. Hafta sonları mahalle kütüphanesinde kitapları konularına göre ayırır, küçük çocuklara sesli masal okur. Herkesin bilgiye kolay ulaşmasını ister.',
    aspects: {
      appearance: { value: 'Güler yüzlü, enerjik ve düzenli', evidence: 'Güler yüzlü olduğu metinde belirtiliyor.' },
      personality: { value: 'Yardımsever, sorumlu ve sabırlı', evidence: 'Gönüllü olarak kitapları düzenliyor.' },
      feelings: { value: 'Neşeli ve paylaşımcı', evidence: 'Masal okurken mutluluk veriyor.' },
      actions: { value: 'Kitapları ayırıp çocuklara masal okuyor', evidence: 'Hafta sonu kütüphanede çalışıyor.' },
      goal: { value: 'Herkesin kitaba kolayca ulaşması', evidence: 'Düzenli kütüphane için çabalıyor.' },
      relationships: { value: 'Çocuklarla sıcak ve destekleyici', evidence: 'Küçüklere masal okuyarak ilgileniyor.' },
    },
    changeStart: 'Dağınık raflar yüzünden çocukların kitap bulmakta zorlandığını gördü.',
    changeEnd: 'Düzenli raflar sayesinde herkesin keyifle okuduğunu gördü.',
    empathyQuestion: 'Sen de okulunda veya mahallende nasıl gönüllü olabilirsin?',
  },
};

export const generateOfflineInfographicCharacterAnalysis = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetKey = String(cp.presetCharacter || 'kaptan-tarik');
  const preset = CHARACTER_PRESETS[presetKey] || CHARACTER_PRESETS['kaptan-tarik'];
  const customName = String(cp.customName || '').trim();
  const isCustom = Boolean(customName);
  const characterName = customName || preset.name;

  const workMode: InfographicCharacterAnalysisPayload['workMode'] =
    cp.workMode === 'blank' ? 'blank' : cp.workMode === 'filled' ? 'filled' : 'guided';
  const layoutStyle: InfographicCharacterAnalysisPayload['layoutStyle'] =
    cp.layoutStyle === 'modern'
      ? 'modern'
      : cp.layoutStyle === 'minimal'
      ? 'minimal'
      : 'dyslexic-high-contrast';
  const includeBioBox = cp.includeBioBox !== undefined ? Boolean(cp.includeBioBox) : true;
  const includeEvidence = cp.includeEvidence !== undefined ? Boolean(cp.includeEvidence) : true;
  const includeChangeBox = cp.includeChangeBox !== undefined ? Boolean(cp.includeChangeBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const aspects: CharacterAspect[] = ASPECT_META.map((meta) => ({
    ...meta,
    value: isCustom ? '' : preset.aspects[meta.key].value,
    evidence: isCustom ? '' : preset.aspects[meta.key].evidence,
    color: layoutStyle === 'minimal' ? '#0F172A' : meta.color,
    softBg: layoutStyle === 'minimal' ? '#F8FAFC' : meta.softBg,
  }));

  const payload: InfographicCharacterAnalysisPayload = {
    characterName,
    characterIcon: isCustom ? '👤' : preset.icon,
    sourceTitle: isCustom ? 'Kendi Hikayem' : preset.sourceTitle,
    bioText: isCustom
      ? `"${characterName}" karakterini tanıtan metni okuyarak aşağıdaki 6 analiz kartını doldur.`
      : preset.bio,
    workMode,
    layoutStyle,
    includeBioBox,
    includeEvidence,
    includeChangeBox,
    includeSelfEval,
    aspects,
    changeStart: isCustom ? '' : preset.changeStart,
    changeEnd: isCustom ? '' : preset.changeEnd,
    empathyQuestion: isCustom
      ? `${characterName}’ın yerinde olsaydın ne yapardın?`
      : preset.empathyQuestion,
  };

  const title = `Karakter Analizi Panosu: ${characterName}`;
  const worksheet = buildCompactWorksheet({
    title,
    instruction:
      'Karakteri tanıtan metni oku. Aşağıdaki 6 başlıkta kahramanın özelliklerini yaz ve varsa metinden kanıtını ekle.',
    pedagogicalNote:
      'Karakter analizi panosu, metin içi kanıt bulma, empati kurma ve kişilik özelliklerini ayırt etme becerilerini görsel olarak destekler.',
    difficulty,
    targetSkills: ['Karakter Analizi', 'Kanıta Dayalı Okuma', 'Empati'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · Stil: ${layoutStyle}` } },
      {
        type: 'table',
        content: {
          headers: ['Özellik', 'Analiz', 'Metinden Kanıt'],
          rows: aspects.map((a) => [
            a.label,
            workMode === 'filled' ? a.value : '____',
            workMode === 'filled' ? a.evidence : '____',
          ]),
        },
      },
    ],
  });

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    characterAnalysisData: InfographicCharacterAnalysisPayload;
  };
  enriched.activityType = ActivityType.INFOGRAPHIC_CHARACTER_ANALYSIS;
  enriched.characterAnalysisData = payload;

  return [enriched];
};
