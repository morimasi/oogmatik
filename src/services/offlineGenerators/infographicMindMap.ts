import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export interface MindMapBranch {
  id: number;
  title: string;
  icon: string;
  color: string;
  softBg: string;
  items: Array<{ text: string; isBlank: boolean }>;
}

export interface InfographicMindMapPayload {
  centralTopic: string;
  centralIcon: string;
  workMode: 'guided' | 'blank' | 'filled';
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeSummaryBox: boolean;
  includeSelfEval: boolean;
  branchCount: number;
  subBranchCount: number;
  branches: MindMapBranch[];
}

interface MindMapPreset {
  centralTopic: string;
  centralIcon: string;
  branches: Array<{ title: string; icon: string; items: string[] }>;
}

const BRANCH_PALETTE = [
  { color: '#0284C7', softBg: '#F0F9FF' },
  { color: '#059669', softBg: '#ECFDF5' },
  { color: '#D97706', softBg: '#FFFBEB' },
  { color: '#7C3AED', softBg: '#F5F3FF' },
  { color: '#BE123C', softBg: '#FFF1F2' },
  { color: '#0F766E', softBg: '#F0FDFA' },
];

const MIND_MAP_PRESETS: Record<string, MindMapPreset> = {
  'su-dongusu': {
    centralTopic: 'Su Döngüsü',
    centralIcon: '💧',
    branches: [
      { title: 'Buharlaşma', icon: '☀️', items: ['Güneş suyu ısıtır', 'Su buharı yükselir', 'Deniz ve göllerden başlar'] },
      { title: 'Yoğuşma', icon: '☁️', items: ['Buhar soğur', 'Bulutlar oluşur', 'Küçük su damlacıkları'] },
      { title: 'Yağış', icon: '🌧️', items: ['Yağmur yağar', 'Kar ve dolu oluşur', 'Yeryüzüne döner'] },
      { title: 'Toplanma', icon: '🌊', items: ['Nehirler denizlere akar', 'Yer altı suları birikir', 'Döngü yeniden başlar'] },
      { title: 'Canlılara Etkisi', icon: '🌿', items: ['Bitkiler büyür', 'İçme suyu sağlanır', 'Doğa canlı kalır'] },
      { title: 'Su Tasarrufu', icon: '🚿', items: ['Musluğu kapat', 'Duş süresini kısalt', 'Yağmur suyunu koru'] },
    ],
  },
  'saglikli-yasam': {
    centralTopic: 'Sağlıklı Yaşam',
    centralIcon: '💚',
    branches: [
      { title: 'Beslenme', icon: '🥗', items: ['Sebze ve meyve ye', 'Bol su iç', 'Kahvaltıyı atlama'] },
      { title: 'Hareket & Spor', icon: '🏃', items: ['Günde 30 dk yürüyüş', 'Esneme hareketleri', 'Açık havada oyun'] },
      { title: 'Düzenli Uyku', icon: '😴', items: ['Erken yatıp uyan', 'Ekranı uykudan önce kapat', 'Odayı havalandır'] },
      { title: 'Temizlik & Hijyen', icon: '🧼', items: ['Ellerini sık yıka', 'Dişlerini günde 2 kez fırçala', 'Temiz kıyafet giy'] },
      { title: 'Zihin Sağlığı', icon: '🧠', items: ['Kitap oku', 'Duygularını paylaş', 'Mola vermeyi unutma'] },
      { title: 'Güvenlik', icon: '🛡️', items: ['Kask ve kemer tak', 'Doktor kontrolüne git', 'Aşılarını takip et'] },
    ],
  },
  'gunes-sistemi': {
    centralTopic: 'Güneş Sistemi',
    centralIcon: '🪐',
    branches: [
      { title: 'Güneş', icon: '☀️', items: ['Merkezdeki yıldızdır', 'Isı ve ışık kaynağı', 'Dev bir gaz küresi'] },
      { title: 'İç Gezegenler', icon: '🌍', items: ['Merkür ve Venüs', 'Dünya (yaşam var)', 'Mars (kızıl gezegen)'] },
      { title: 'Dış Gezegenler', icon: '🪐', items: ['Jüpiter ve Satürn', 'Uranüs ve Neptün', 'Gaz devleridir'] },
      { title: 'Uydular', icon: '🌙', items: ['Ay Dünya’nın uydusu', 'Gezegen çevresinde döner', 'Işığı yansıtır'] },
      { title: 'Hareketler', icon: '🔄', items: ['Kendi ekseninde döner', 'Güneş çevresinde dolanır', 'Gece-gündüz ve mevsim'] },
      { title: 'Uzay Araştırmaları', icon: '🚀', items: ['Teleskopla gözlem', 'Uydu ve roketler', 'Astronot görevleri'] },
    ],
  },
  'kitap-okumak': {
    centralTopic: 'Kitap Okumak',
    centralIcon: '📚',
    branches: [
      { title: 'Kelime Hazinesi', icon: '🗣️', items: ['Yeni kelimeler öğretir', 'Güzel ifade kazandırır', 'Yazma becerisini artırır'] },
      { title: 'Hayal Gücü', icon: '🌈', items: ['Yeni dünyalar açar', 'Yaratıcı düşünmeyi besler', 'Olayları canlandırır'] },
      { title: 'Dikkat & Odak', icon: '🎯', items: ['Sabırla okumayı öğretir', 'Hafızayı güçlendirir', 'Anlamayı derinleştirir'] },
      { title: 'Empati', icon: '❤️', items: ['Farklı duyguları tanıtır', 'Başkasını anlamayı sağlar', 'Hoşgörüyü artırır'] },
      { title: 'Bilgi Kazanımı', icon: '💡', items: ['Merak duygusunu büyütür', 'Genel kültürü geliştirir', 'Sorulara cevap verir'] },
      { title: 'Okuma Alışkanlığı', icon: '⏰', items: ['Her gün 20 dk oku', 'Sessiz bir köşe seç', 'Sevdiğin türü keşfet'] },
    ],
  },
  'geri-donusum': {
    centralTopic: 'Geri Dönüşüm',
    centralIcon: '♻️',
    branches: [
      { title: 'Kâğıt & Karton', icon: '📄', items: ['Mavi kutuya atılır', 'Ağaçları korur', 'Defter ve kutu olur'] },
      { title: 'Plastik', icon: '🧴', items: ['Sarı kutuya atılır', 'Doğada çok uzun kalır', 'Sıkıştırıp atılmalı'] },
      { title: 'Cam', icon: '🫙', items: ['Yeşil kutuya atılır', 'Sonsuz kez dönüşür', 'Kırılmadan bırak'] },
      { title: 'Metal', icon: '🥫', items: ['Gri kutuya atılır', 'Enerji tasarrufu sağlar', 'Kutu ve tenekeler'] },
      { title: 'Atık Pil & Elektronik', icon: '🔋', items: ['Özel kutuya atılır', 'Toprağı korur', 'Çöpe asla atılmaz'] },
      { title: '3R Kuralı', icon: '🌱', items: ['Azalt (Reduce)', 'Yeniden kullan (Reuse)', 'Geri dönüştür (Recycle)'] },
    ],
  },
  mevsimler: {
    centralTopic: 'Mevsimler',
    centralIcon: '🌦️',
    branches: [
      { title: 'İlkbahar', icon: '🌸', items: ['Çiçekler açar', 'Hava ılınmaya başlar', 'Mart–Nisan–Mayıs'] },
      { title: 'Yaz', icon: '☀️', items: ['Sıcak ve güneşli', 'Uzun gündüzler', 'Haziran–Temmuz–Ağustos'] },
      { title: 'Sonbahar', icon: '🍂', items: ['Yapraklar dökülür', 'Rüzgar ve yağmur artar', 'Eylül–Ekim–Kasım'] },
      { title: 'Kış', icon: '❄️', items: ['Soğuk ve karlı', 'Kalın giysiler giyilir', 'Aralık–Ocak–Şubat'] },
      { title: 'Oluşum Nedeni', icon: '🌍', items: ['Dünya’nın eksen eğikliği', 'Güneş etrafında dolanma', 'Işık açısı değişimi'] },
      { title: 'Canlılara Etkisi', icon: '🦅', items: ['Kuşların göçü', 'Kış uykusu', 'Hasat zamanları'] },
    ],
  },
};

export const generateOfflineInfographicMindMap = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetKey = String(cp.presetKey || 'su-dongusu');
  const preset = MIND_MAP_PRESETS[presetKey] || MIND_MAP_PRESETS['su-dongusu'];
  const customTopic = String(cp.centralTopic || '').trim();
  const isCustom = Boolean(customTopic);
  const centralTopic = customTopic || preset.centralTopic;

  const branchCount = Math.min(Math.max(resolveCompactCount(options, 6), 4), 6);
  const subBranchCount = Math.min(Math.max(Number(cp.subBranchCount) || 3, 2), 3);
  const workMode: InfographicMindMapPayload['workMode'] =
    cp.workMode === 'blank' ? 'blank' : cp.workMode === 'filled' ? 'filled' : 'guided';
  const layoutStyle: InfographicMindMapPayload['layoutStyle'] =
    cp.layoutStyle === 'modern'
      ? 'modern'
      : cp.layoutStyle === 'minimal'
      ? 'minimal'
      : 'dyslexic-high-contrast';
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const branches: MindMapBranch[] = Array.from({ length: branchCount }, (_, idx) => {
    const palette = BRANCH_PALETTE[idx % BRANCH_PALETTE.length];
    const presetBranch = preset.branches[idx % preset.branches.length];

    const items = Array.from({ length: subBranchCount }, (_, sIdx) => {
      if (isCustom || workMode === 'blank') {
        return { text: '', isBlank: true };
      }
      const rawText = presetBranch.items[sIdx] || '';
      if (workMode === 'filled') {
        return { text: rawText, isBlank: false };
      }
      // guided: show first item as model example, leave remaining as blank lines
      return sIdx === 0 ? { text: rawText, isBlank: false } : { text: '', isBlank: true };
    });

    return {
      id: idx + 1,
      title: isCustom ? `${idx + 1}. Ana Dal` : presetBranch.title,
      icon: isCustom ? '💡' : presetBranch.icon,
      color: layoutStyle === 'minimal' ? '#0F172A' : palette.color,
      softBg: layoutStyle === 'minimal' ? '#F8FAFC' : palette.softBg,
      items,
    };
  });

  const payload: InfographicMindMapPayload = {
    centralTopic,
    centralIcon: isCustom ? '🧠' : preset.centralIcon,
    workMode,
    layoutStyle,
    includeSummaryBox,
    includeSelfEval,
    branchCount,
    subBranchCount,
    branches,
  };

  const title = `Zihin Haritası: ${centralTopic}`;
  const worksheet = buildCompactWorksheet({
    title,
    instruction: `Ortadaki "${centralTopic}" ana konusundan çıkan her dalı incele. Eksik alt fikirleri kendi bilgilerinle tamamla ve ana fikri özet kutusuna yaz.`,
    pedagogicalNote:
      'Zihin haritaları sözel bilgileri radyal ve renkli bağlantılara dönüştürerek uzun süreli bellek kodlamasını ve yaratıcı çağrışımı güçlendirir.',
    difficulty,
    targetSkills: ['Çağrışım', 'Görsel Organizasyon', 'Özetleme'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · ${branchCount} Ana Dal` } },
      {
        type: 'table',
        content: {
          headers: ['Ana Dal', 'Alt Fikirler'],
          rows: branches.map((b) => [b.title, b.items.map((i) => i.text || '________').join(' · ')]),
        },
      },
    ],
  });

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    infographicMindMapData: InfographicMindMapPayload;
  };
  enriched.activityType = ActivityType.INFOGRAPHIC_MIND_MAP;
  enriched.infographicMindMapData = payload;

  return [enriched];
};
