import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export interface InfographicStoryMapPayload {
  storyTitle: string;
  storyIcon: string;
  storyText: string;
  workMode: 'guided' | 'blank' | 'filled';
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeStoryBox: boolean;
  includeConflictResolution: boolean;
  includeSummaryBox: boolean;
  includeSelfEval: boolean;
  characters: string;
  setting: string;
  beginning: string;
  middle: string;
  ending: string;
  problem: string;
  solution: string;
  moral: string;
}

interface StoryPreset {
  title: string;
  icon: string;
  text: string;
  characters: string;
  setting: string;
  beginning: string;
  middle: string;
  ending: string;
  problem: string;
  solution: string;
  moral: string;
}

const STORY_PRESETS: Record<string, StoryPreset> = {
  'deniz-feneri': {
    title: 'Deniz Feneri Bekçisi',
    icon: '🗼',
    text: 'Fırtınalı bir sonbahar akşamında küçük bir kasabadaki deniz fenerinin lambası aniden söndü. Bekçi Tarık ve torunu Ada, yedek lambayı alıp hızla dar merdivenlerden tepeye tırmandılar. Birlikte lambayı tamir ettiler ve ışık yeniden yanınca açık denizdeki balıkçı teknesi limana güvenle döndü.',
    characters: 'Bekçi Tarık, torunu Ada',
    setting: 'Deniz feneri, fırtınalı sonbahar akşamı',
    beginning: 'Deniz feneri her akşam teknelere yol gösteriyordu.',
    middle: 'Fırtına sırasında fenerin lambası aniden söndü.',
    ending: 'Işık yeniden yandı ve balıkçı teknesi güvenle döndü.',
    problem: 'Fener sönünce balıkçı teknesi yönünü kaybetme tehlikesi yaşadı.',
    solution: 'Tarık ve Ada yedek lambayı takıp feneri hızlıca onardılar.',
    moral: 'Sorumluluk ve dayanışma zor anlarda hayat kurtarır.',
  },
  'ucurtma-yarisi': {
    title: 'Uçurtma Yarışı',
    icon: '🪁',
    text: 'Bahar şenliğinde Can kendi yaptığı mavi uçurtmayla tepeye çıktı. Tam yarış başlarken güçlü bir rüzgâr uçurtmanın ipini kopardı. Arkadaşı Selin kendi yedek ipini paylaştı; ikisi uçurtmayı birlikte onarıp gökyüzüne bıraktılar ve en uyumlu takım ödülünü kazandılar.',
    characters: 'Can ve arkadaşı Selin',
    setting: 'Kasaba tepesi, bahar şenliği günü',
    beginning: 'Can yarışa kendi yaptığı mavi uçurtmayla katıldı.',
    middle: 'Güçlü rüzgâr uçurtmanın ipini kopardı.',
    ending: 'Uçurtmayı birlikte uçurup en uyumlu takım ödülünü aldılar.',
    problem: 'Uçurtmanın ipi yarışın başında koptu.',
    solution: 'Selin yedek ipini paylaşarak Can’a yardım etti.',
    moral: 'Paylaşmak ve takım olmak kazanmaktan daha değerlidir.',
  },
  'sinif-bahcesi': {
    title: 'Sınıf Bahçesi',
    icon: '🌻',
    text: '3-B sınıfı okul bahçesinin boş köşesine ayçiçeği dikmeye karar verdi. Ancak toprak çok sertti ve bahçe sulama kabı kayıptı. Öğrenciler iş bölümü yaptı: bir grup toprağı yumuşattı, bir grup eski şişelerden sulama kabı yaptı. Yaz gelince bahçe sarı çiçeklerle doldu.',
    characters: '3-B sınıfı öğrencileri',
    setting: 'Okul bahçesi, ilkbahar ve yaz',
    beginning: 'Sınıf boş köşeye ayçiçeği dikmeye karar verdi.',
    middle: 'Toprak sertti ve sulama kabı yoktu.',
    ending: 'Çiçekler büyüdü ve bahçe rengârenk oldu.',
    problem: 'Sulama kabı kayıptı ve toprak ekime uygun değildi.',
    solution: 'İş bölümü yapıp geri dönüşüm şişelerinden sulama kabı ürettiler.',
    moral: 'Planlama ve yaratıcı çözümle her engel aşılır.',
  },
  'saat-kulesi': {
    title: 'Eski Saat Kulesi',
    icon: '🕰️',
    text: 'Meydandaki eski saat kulesi bir sabah durdu ve bütün kasaba saatleri şaşırdı. Saat ustası Yusuf, çarkların arasına sıkışmış küçük bir kuş yuvası buldu. Yuva zarar görmesin diye yavruları güvenli bir sepete taşıyıp yakındaki ağaca yerleştirdi, ardından saati yeniden çalıştırdı.',
    characters: 'Saat ustası Yusuf ve kuş yavruları',
    setting: 'Kasaba meydanındaki saat kulesi, sabah',
    beginning: 'Meydandaki saat kulesi aniden durdu.',
    middle: 'Çarkların arasında bir kuş yuvası olduğu fark edildi.',
    ending: 'Kuşlar güvende kaldı ve saat tekrar çalışmaya başladı.',
    problem: 'Yuva yüzünden saat kulesinin çarkları kilitlenmişti.',
    solution: 'Usta Yusuf yuvayı dikkatlice güvenli bir ağaca taşıdı.',
    moral: 'Sorunları çözerken canlılara saygı göstermek gerekir.',
  },
  'orman-tilkisi': {
    title: 'Kırmızı Atkılı Tilki',
    icon: '🦊',
    text: 'Kışın en soğuk gününde küçük tilki Pamuk’un atkısı çalılara takılıp koptu. Ormandaki arkadaşı kirpi Diken ve tavşan Kartopu ona yardım etmek için sıcak yün ipler topladılar. Hep birlikte yeni ve uzun bir atkı ördüler; Pamuk soğuktan korunarak neşeyle oyununa devam etti.',
    characters: 'Tilki Pamuk, kirpi Diken, tavşan Kartopu',
    setting: 'Karlı orman, kış günü',
    beginning: 'Soğuk bir kış gününde Pamuk ormanda oynuyordu.',
    middle: 'Atkısı çalılara takılarak koptu ve üşümeye başladı.',
    ending: 'Arkadaşlarının ördüğü yeni atkıyla neşeyle oynadı.',
    problem: 'Soğuk havada Pamuk’un atkısı koptu.',
    solution: 'Arkadaşları yün ip toplayıp yeni bir atkı ördüler.',
    moral: 'Gerçek dostluk ihtiyaç anında belli olur.',
  },
};

export const generateOfflineInfographicStoryMap = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetKey = String(cp.presetStory || 'deniz-feneri');
  const preset = STORY_PRESETS[presetKey] || STORY_PRESETS['deniz-feneri'];
  const customTitle = String(cp.customTitle || '').trim();
  const isCustom = Boolean(customTitle);
  const storyTitle = customTitle || preset.title;

  const workMode: InfographicStoryMapPayload['workMode'] =
    cp.workMode === 'blank' ? 'blank' : cp.workMode === 'filled' ? 'filled' : 'guided';
  const layoutStyle: InfographicStoryMapPayload['layoutStyle'] =
    cp.layoutStyle === 'modern'
      ? 'modern'
      : cp.layoutStyle === 'minimal'
      ? 'minimal'
      : 'dyslexic-high-contrast';
  const includeStoryBox = cp.includeStoryBox !== undefined ? Boolean(cp.includeStoryBox) : true;
  const includeConflictResolution =
    cp.includeConflictResolution !== undefined ? Boolean(cp.includeConflictResolution) : true;
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const payload: InfographicStoryMapPayload = {
    storyTitle,
    storyIcon: isCustom ? '🗺️' : preset.icon,
    storyText: isCustom
      ? `"${storyTitle}" adlı hikayeyi okuduktan sonra aşağıdaki hikaye haritasının bölümlerini doldur.`
      : preset.text,
    workMode,
    layoutStyle,
    includeStoryBox,
    includeConflictResolution,
    includeSummaryBox,
    includeSelfEval,
    characters: isCustom ? '' : preset.characters,
    setting: isCustom ? '' : preset.setting,
    beginning: isCustom ? '' : preset.beginning,
    middle: isCustom ? '' : preset.middle,
    ending: isCustom ? '' : preset.ending,
    problem: isCustom ? '' : preset.problem,
    solution: isCustom ? '' : preset.solution,
    moral: isCustom ? '' : preset.moral,
  };

  const title = `Hikaye Haritası: ${storyTitle}`;
  const worksheet = buildCompactWorksheet({
    title,
    instruction:
      'Hikayeyi dikkatlice oku. Kahramanları, olayın geçtiği yer-zamanı ve serim-düğüm-çözüm basamaklarını haritaya yerleştir.',
    pedagogicalNote:
      'Hikaye haritası şeması, olay örgüsünü görsel sıraya dökerek disleksi ve DEHB desteğine ihtiyacı olan öğrencilerin anlatım ve özetleme becerisini güçlendirir.',
    difficulty,
    targetSkills: ['Hikaye Analizi', 'Olay Sıralama', 'Ana Fikir'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · Stil: ${layoutStyle}` } },
      {
        type: 'table',
        content: {
          headers: ['Bölüm', 'Notum'],
          rows: [
            ['Kahramanlar', workMode === 'filled' ? payload.characters : '____'],
            ['Yer & Zaman', workMode === 'filled' ? payload.setting : '____'],
            ['Serim / Düğüm / Çözüm', workMode === 'filled' ? `${payload.beginning} → ${payload.ending}` : '____'],
          ],
        },
      },
    ],
  });

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    storyMapData: InfographicStoryMapPayload;
  };
  enriched.activityType = ActivityType.INFOGRAPHIC_STORY_MAP;
  enriched.storyMapData = payload;

  return [enriched];
};
