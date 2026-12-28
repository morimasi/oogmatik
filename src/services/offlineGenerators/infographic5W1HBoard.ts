import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export interface FiveWOneHBoardCard {
  key: 'kim' | 'ne' | 'nerede' | 'ne_zaman' | 'nasil' | 'neden';
  label: string;
  icon: string;
  hintQuestion: string;
  answer: string;
  isBlank: boolean;
  color: string;
  softBg: string;
}

export interface Infographic5W1HBoardPayload {
  topicTitle: string;
  topicIcon: string;
  storyText: string;
  workMode: 'guided' | 'blank' | 'filled';
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeStoryBox: boolean;
  includeHintQuestions: boolean;
  includeSummaryBox: boolean;
  includeSelfEval: boolean;
  cards: FiveWOneHBoardCard[];
  summarySample: string;
}

interface BoardPreset {
  title: string;
  icon: string;
  story: string;
  answers: Record<FiveWOneHBoardCard['key'], string>;
  summarySample: string;
}

const BOARD_META: Array<{
  key: FiveWOneHBoardCard['key'];
  label: string;
  icon: string;
  hint: string;
  color: string;
  softBg: string;
}> = [
  { key: 'kim', label: 'KİM?', icon: '👤', hint: 'Olayda hangi kişi veya canlı var?', color: '#0284C7', softBg: '#F0F9FF' },
  { key: 'ne', label: 'NE?', icon: '🎯', hint: 'Ne oldu veya ne yapıldı?', color: '#7C3AED', softBg: '#F5F3FF' },
  { key: 'nerede', label: 'NEREDE?', icon: '📍', hint: 'Bu olay hangi yerde geçti?', color: '#059669', softBg: '#ECFDF5' },
  { key: 'ne_zaman', label: 'NE ZAMAN?', icon: '⏰', hint: 'Hangi gün, mevsim veya saatte oldu?', color: '#D97706', softBg: '#FFFBEB' },
  { key: 'nasil', label: 'NASIL?', icon: '🛠️', hint: 'Olay hangi yöntemle gerçekleşti?', color: '#0E7490', softBg: '#ECFEFF' },
  { key: 'neden', label: 'NEDEN?', icon: '❓', hint: 'Bu olayın sebebi neydi?', color: '#BE123C', softBg: '#FFF1F2' },
];

const BOARD_PRESETS: Record<string, BoardPreset> = {
  'kayip-pusula': {
    title: 'Kayıp Pusula',
    icon: '🧭',
    story:
      'Pazar sabahı Kerem ve ablası Elif, orman parkında yürüyüş yaparken patikanın kenarında eski bir pusula buldular. Pusulayı düşüren kişiyi bulmak için parkın girişindeki danışma masasına götürdüler. Çünkü bu pusulanın sahibinin ona çok değer verdiğini biliyorlardı.',
    answers: {
      kim: 'Kerem ve ablası Elif',
      ne: 'Eski bir pusula bulup danışmaya teslim ettiler',
      nerede: 'Orman parkındaki patika kenarında',
      ne_zaman: 'Pazar sabahı',
      nasil: 'Dikkatlice yürürken görüp danışma masasına götürerek',
      neden: 'Sahibinin pusulaya çok değer verdiğini bildikleri için',
    },
    summarySample: 'Pazar sabahı orman parkında Kerem ve Elif buldukları pusulayı sahibine ulaşması için danışmaya verdiler.',
  },
  'orman-senligi': {
    title: 'Orman Şenliği',
    icon: '🌲',
    story:
      'İlkbaharın ilk cumartesi günü okul öğrencileri, öğretmenleriyle birlikte şehir ormanında doğa şenliği düzenlediler. Her grup yere düşen çöpleri toplayıp renkli geri dönüşüm kutularına attı. Etkinliği, doğayı temiz tutmak ve ağaçları korumak amacıyla gerçekleştirdiler.',
    answers: {
      kim: 'Okul öğrencileri ve öğretmenleri',
      ne: 'Doğa şenliği ve çevre temizliği yaptılar',
      nerede: 'Şehir ormanında',
      ne_zaman: 'İlkbaharın ilk cumartesi günü',
      nasil: 'Gruplara ayrılıp çöpleri renkli kutulara ayırarak',
      neden: 'Doğayı temiz tutmak ve ağaçları korumak için',
    },
    summarySample: 'Öğrenciler ilkbaharda şehir ormanında doğayı korumak için gruplar hâlinde temizlik şenliği yaptılar.',
  },
  'uzay-gozlemevi': {
    title: 'Uzay Gözlemevi',
    icon: '🔭',
    story:
      'Cuma akşamı gökyüzü açıkken Zeynep, babasıyla birlikte tepedeki gözlemevine gitti. Büyük teleskopla Ay’ın kraterlerini ve parlak yıldızları tek tek incelediler. Okuldaki fen ödevi için gökyüzü hakkında gerçek gözlemler yapmak istiyorlardı.',
    answers: {
      kim: 'Zeynep ve babası',
      ne: 'Ay’ın kraterlerini ve yıldızları gözlemlediler',
      nerede: 'Tepedeki uzay gözlemevinde',
      ne_zaman: 'Cuma akşamı, gökyüzü açıkken',
      nasil: 'Büyük teleskopla tek tek inceleyerek',
      neden: 'Fen ödevi için gerçek gözlemler yapmak istedikleri için',
    },
    summarySample: 'Zeynep ve babası cuma akşamı ödev için gözlemevinde teleskopla Ay’ı ve yıldızları incelediler.',
  },
  'mahalle-firini': {
    title: 'Mahalle Fırını',
    icon: '🥖',
    story:
      'Sabah erkenden fırıncı Hasan Usta, sıcak simitleri tepsilere dizerek dükkanın önündeki camekâna koydu. Okula giden çocuklar taze simit kokusunu takip ederek sıraya girdiler. Hasan Usta, çocukların güne mutlu ve enerjik başlamasını istiyordu.',
    answers: {
      kim: 'Fırıncı Hasan Usta ve çocuklar',
      ne: 'Sıcak simitleri hazırlayıp camekâna dizdi',
      nerede: 'Mahalle fırınında',
      ne_zaman: 'Sabah erkenden',
      nasil: 'Tepsilere düzenli şekilde yerleştirerek',
      neden: 'Çocukların güne mutlu ve enerjik başlaması için',
    },
    summarySample: 'Sabah erkenden Hasan Usta, çocukların mutlu başlaması için mahalle fırınında taze simitler hazırladı.',
  },
  'kutuphane-gizemi': {
    title: 'Kütüphane Gizemi',
    icon: '📚',
    story:
      'Öğle arasında Ece, okul kütüphanesinin arka rafında kapağı olmayan eski bir masal kitabı fark etti. Kitabı görevli öğretmene götürüp birlikte yeni bir karton kapak hazırladılar. Kitabın sayfalarının yıpranmaması ve diğer arkadaşlarının da okuyabilmesi için özen gösterdiler.',
    answers: {
      kim: 'Ece ve kütüphane görevlisi öğretmen',
      ne: 'Eski masal kitabına yeni kapak yaptılar',
      nerede: 'Okul kütüphanesinin arka rafında',
      ne_zaman: 'Öğle arasında',
      nasil: 'Birlikte karton kapak hazırlayıp onararak',
      neden: 'Kitabın yıpranmaması ve herkesin okuyabilmesi için',
    },
    summarySample: 'Öğle arasında Ece ve öğretmeni kütüphanede buldukları eski masal kitabını koruyabilmek için onardılar.',
  },
  'geri-donusum': {
    title: 'Geri Dönüşüm Günü',
    icon: '♻️',
    story:
      'Çarşamba günü 4-A sınıfı öğrencileri, okul bahçesinde atık kâğıt ve plastikleri bir araya topladılar. Toplanan malzemeleri tartıp belediyenin geri dönüşüm aracına teslim ettiler. Amaçları hem okul çevresini temizlemek hem de doğal kaynakları korumaktı.',
    answers: {
      kim: '4-A sınıfı öğrencileri',
      ne: 'Atık kâğıt ve plastikleri toplayıp teslim ettiler',
      nerede: 'Okul bahçesinde',
      ne_zaman: 'Çarşamba günü',
      nasil: 'Tartıp belediyenin geri dönüşüm aracına vererek',
      neden: 'Okulu temizlemek ve doğal kaynakları korumak için',
    },
    summarySample: '4-A sınıfı çarşamba günü doğal kaynakları korumak için atıkları toplayıp geri dönüşüm aracına verdi.',
  },
};

export const generateOfflineInfographic5W1HBoard = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetKey = String(cp.presetTopic || 'kayip-pusula');
  const preset = BOARD_PRESETS[presetKey] || BOARD_PRESETS['kayip-pusula'];
  const customTopic = String(cp.customTopic || '').trim();
  const isCustom = Boolean(customTopic);
  const topicTitle = customTopic || preset.title;

  const workMode: Infographic5W1HBoardPayload['workMode'] =
    cp.workMode === 'blank' ? 'blank' : cp.workMode === 'filled' ? 'filled' : 'guided';
  const layoutStyle: Infographic5W1HBoardPayload['layoutStyle'] =
    cp.layoutStyle === 'modern'
      ? 'modern'
      : cp.layoutStyle === 'minimal'
      ? 'minimal'
      : 'dyslexic-high-contrast';
  const includeStoryBox = cp.includeStoryBox !== undefined ? Boolean(cp.includeStoryBox) : true;
  const includeHintQuestions = cp.includeHintQuestions !== undefined ? Boolean(cp.includeHintQuestions) : true;
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const cards: FiveWOneHBoardCard[] = BOARD_META.map((meta, idx) => {
    const answerText = isCustom ? '' : preset.answers[meta.key];
    let isBlank = false;
    if (isCustom || workMode === 'blank') {
      isBlank = true;
    } else if (workMode === 'guided') {
      // Show Kim and Ne as model examples to build confidence (ZPD)
      isBlank = idx >= 2;
    }

    return {
      key: meta.key,
      label: meta.label,
      icon: meta.icon,
      hintQuestion: meta.hint,
      answer: answerText,
      isBlank,
      color: layoutStyle === 'minimal' ? '#0F172A' : meta.color,
      softBg: layoutStyle === 'minimal' ? '#F8FAFC' : meta.softBg,
    };
  });

  const payload: Infographic5W1HBoardPayload = {
    topicTitle,
    topicIcon: isCustom ? '📋' : preset.icon,
    storyText: isCustom
      ? `"${topicTitle}" konusunu anlatan kısa metni buraya okuyun veya öğretmeninizin verdiği paragrafı inceleyin.`
      : preset.story,
    workMode,
    layoutStyle,
    includeStoryBox,
    includeHintQuestions,
    includeSummaryBox,
    includeSelfEval,
    cards,
    summarySample: isCustom ? '' : preset.summarySample,
  };

  const title = `5N1K Panosu: ${topicTitle}`;
  const profileObj = options.studentProfile as { learningDisabilityProfile?: string } | undefined;
  const profileNote =
    profileObj?.learningDisabilityProfile === 'dyslexia'
      ? 'Disleksi desteği odaklı renk kodlu 5N1K kutuları ve geniş satır aralıklı metin, okuduğunu anlama ve bilgi ayıklama sürecini kolaylaştırır.'
      : '5N1K görsel panosu, öğrencinin metindeki temel unsurları (kim, ne, nerede, ne zaman, nasıl, neden) yapılandırılmış biçimde ayırt etmesini sağlar.';

  const worksheet = buildCompactWorksheet({
    title,
    instruction: 'Metni dikkatlice oku. Aşağıdaki 6 kutucuğa soruların yanıtlarını kısa ve anlaşılır cümlelerle yaz.',
    pedagogicalNote: profileNote,
    difficulty,
    targetSkills: ['Okuduğunu Anlama', '5N1K Analizi', 'Bilgi Organizasyonu'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · Stil: ${layoutStyle}` } },
      {
        type: 'table',
        content: {
          headers: ['Soru', 'Yanıt'],
          rows: cards.map((c) => [c.label, c.isBlank ? '________________' : c.answer]),
        },
      },
    ],
  });

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    fiveWOneHBoardData: Infographic5W1HBoardPayload;
  };
  enriched.activityType = ActivityType.INFOGRAPHIC_5W1H_BOARD;
  enriched.fiveWOneHBoardData = payload;

  return [enriched];
};
