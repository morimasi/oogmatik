import { ActivityType } from '../../types/activity';
import { GeneratorOptions } from '../../types/core';
import { shuffle } from './helpers';

export interface ConceptMapNode {
  id: string;
  label: string;
  parentId?: string;
  level: number;
  isMissing: boolean;
  isEmpty: boolean;
  displayLabel: string;
  icon?: string;
}

export interface ConceptMapEdge {
  from: string;
  to: string;
}

export interface ConceptMapPayload {
  topic: string;
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  workMode: 'guided' | 'blank' | 'filled';
  nodes: ConceptMapNode[];
  edges: ConceptMapEdge[];
  wordBank: string[];
  includeWordBank: boolean;
  includeSummaryBox: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
  answerKey: Array<{ label: string; missing: boolean }>;
}

interface RawConceptNode {
  id: string;
  label: string;
  parentId?: string;
  type?: 'root';
  icon?: string;
}

const CONCEPT_DB: Record<string, RawConceptNode[]> = {
  'Güneş Sistemi': [
    { id: '1', label: 'Güneş Sistemi', type: 'root', icon: 'Sun' },
    { id: '2', label: 'Gezegenler', parentId: '1', icon: 'Orbit' },
    { id: '3', label: 'Uydular', parentId: '1', icon: 'Moon' },
    { id: '4', label: 'İç Gezegenler', parentId: '2' },
    { id: '5', label: 'Dış Gezegenler', parentId: '2' },
    { id: '6', label: 'Ay', parentId: '3' },
    { id: '7', label: 'Merkür', parentId: '4' },
    { id: '8', label: 'Jüpiter', parentId: '5' },
  ],
  'Besin Kaynakları': [
    { id: '1', label: 'Besinler', type: 'root', icon: 'Apple' },
    { id: '2', label: 'Hayvansal', parentId: '1', icon: 'Beef' },
    { id: '3', label: 'Bitkisel', parentId: '1', icon: 'Wheat' },
    { id: '4', label: 'Et ve Süt', parentId: '2' },
    { id: '5', label: 'Sebze Meyve', parentId: '3' },
    { id: '6', label: 'Tahıllar', parentId: '3' },
    { id: '7', label: 'Yumurta', parentId: '2' },
    { id: '8', label: 'Baklagiller', parentId: '3' },
  ],
  'Ekosistem': [
    { id: '1', label: 'Ekosistem', type: 'root', icon: 'Trees' },
    { id: '2', label: 'Biyotik', parentId: '1', icon: 'Bug' },
    { id: '3', label: 'Abiyotik', parentId: '1', icon: 'Cloud' },
    { id: '4', label: 'Üreticiler', parentId: '2' },
    { id: '5', label: 'Tüketiciler', parentId: '2' },
    { id: '6', label: 'Işık', parentId: '3' },
    { id: '7', label: 'Su ve Isı', parentId: '3' },
    { id: '8', label: 'Ayrıştırıcılar', parentId: '2' },
  ],
  'Su Döngüsü': [
    { id: '1', label: 'Su Döngüsü', type: 'root', icon: 'Droplet' },
    { id: '2', label: 'Buharlaşma', parentId: '1', icon: 'Sun' },
    { id: '3', label: 'Yağış', parentId: '1', icon: 'CloudRain' },
    { id: '4', label: 'Göller ve Denizler', parentId: '2' },
    { id: '5', label: 'Bulutlar', parentId: '2' },
    { id: '6', label: 'Yağmur', parentId: '3' },
    { id: '7', label: 'Kar', parentId: '3' },
    { id: '8', label: 'Yeraltı Suyu', parentId: '3' },
  ],
  'Kesirler': [
    { id: '1', label: 'Kesirler', type: 'root', icon: 'PieChart' },
    { id: '2', label: 'Pay', parentId: '1', icon: 'Fraction' },
    { id: '3', label: 'Payda', parentId: '1', icon: 'Fraction' },
    { id: '4', label: 'Basit Kesir', parentId: '2' },
    { id: '5', label: 'Bileşik Kesir', parentId: '2' },
    { id: '6', label: 'Tam Sayılı Kesir', parentId: '4' },
    { id: '7', label: 'Birim Kesir', parentId: '5' },
    { id: '8', label: 'Denk Kesir', parentId: '5' },
  ],
  'Trafik Kuralları': [
    { id: '1', label: 'Trafik Kuralları', type: 'root', icon: 'TrafficCone' },
    { id: '2', label: 'Yaya Kuralları', parentId: '1', icon: 'Person' },
    { id: '3', label: 'Araç Kuralları', parentId: '1', icon: 'Car' },
    { id: '4', label: 'Kırmızı Işık', parentId: '2' },
    { id: '5', label: 'Yaya Geçidi', parentId: '2' },
    { id: '6', label: 'Emniyet Kemeri', parentId: '3' },
    { id: '7', label: 'Hız Sınırı', parentId: '3' },
    { id: '8', label: 'Kavşak Geçişi', parentId: '3' },
  ],
};

const resolveLevel = (node: RawConceptNode, all: RawConceptNode[]): number => {
  if (node.type === 'root' || !node.parentId) return 0;
  let level = 0;
  let cursor: RawConceptNode | undefined = node;
  const guard = new Set<string>();
  while (cursor?.parentId && !guard.has(cursor.id)) {
    guard.add(cursor.id);
    level += 1;
    cursor = all.find((n) => n.id === cursor?.parentId);
  }
  return level;
};

const normalizeLayoutStyle = (raw: unknown): ConceptMapPayload['layoutStyle'] => {
  if (raw === 'modern' || raw === 'minimal') return raw;
  return 'dyslexic-high-contrast';
};

const normalizeWorkMode = (raw: unknown): ConceptMapPayload['workMode'] => {
  if (raw === 'blank' || raw === 'filled') return raw;
  return 'guided';
};

export const generateOfflineKavramHaritasi = async (
  options: GeneratorOptions
): Promise<Record<string, unknown>[]> => {
  const difficulty = options.difficulty || 'Orta';
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const opts = options as Record<string, unknown>;

  const rawTopic = String(cp.topic || options.topic || opts.concept || 'Güneş Sistemi');
  const topic = CONCEPT_DB[rawTopic] ? rawTopic : 'Güneş Sistemi';
  const layoutStyle = normalizeLayoutStyle(cp.layoutStyle || opts.layoutStyle);
  const workMode = normalizeWorkMode(cp.workMode);
  const depth = Number(cp.depth ?? opts.depth ?? 2);
  const branchCount = Number(cp.branchCount ?? opts.branchCount ?? 0);
  const nodeLimit = Math.min(Math.max(Number(options.itemCount) || (branchCount > 0 ? branchCount + 1 : 6), 4), 8);
  const layoutType = String(cp.layoutType || opts.layoutType || 'tree');
  const nodeStyle = String(cp.nodeStyle || opts.nodeStyle || 'rounded');
  const colorPalette = String(cp.colorPalette || opts.colorPalette || 'pastel');
  const includeWordBank = cp.includeWordBank !== undefined ? Boolean(cp.includeWordBank) : true;
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);

  const database = CONCEPT_DB[topic];
  const maxDepth = Number.isFinite(depth) && depth > 0 ? Math.min(Math.round(depth), 4) : 2;
  const depthFiltered = database.filter((n) => resolveLevel(n, database) <= maxDepth);
  const branchLimited = Number.isFinite(branchCount) && branchCount > 0
    ? [depthFiltered[0], ...depthFiltered.slice(1).filter((n) => n.parentId === '1').slice(0, Math.round(branchCount)), ...depthFiltered.filter((n) => n.parentId && n.parentId !== '1')]
    : depthFiltered;
  const branchUnique = Array.from(new Map(branchLimited.filter(Boolean).map((n) => [n.id, n])).values());
  const limited = [branchUnique[0], ...branchUnique.slice(1, Math.max(nodeLimit, 1))];

  const nonRoot = limited.filter((n) => n.type !== 'root');
  let hideCount = 0;
  if (workMode === 'blank') hideCount = nonRoot.length;
  else if (workMode === 'guided') {
    const fillRatio = Number(cp.fillRatio);
    hideCount = Number.isFinite(fillRatio) && fillRatio > 0
      ? Math.floor(nonRoot.length * ((100 - fillRatio) / 100))
      : Math.ceil(nonRoot.length / 2);
  }
  hideCount = Math.min(Math.max(hideCount, 0), nonRoot.length);

  const missingLabels = shuffle([...nonRoot]).slice(0, hideCount).map((n) => n.label);

  const nodes: ConceptMapNode[] = limited.map((node) => {
    const isMissing = node.type !== 'root' && missingLabels.includes(node.label);
    return {
      ...node,
      level: resolveLevel(node, database),
      isMissing,
      isEmpty: isMissing,
      displayLabel: isMissing ? '' : node.label,
    };
  });

  const edges: ConceptMapEdge[] = limited
    .filter((n) => n.parentId)
    .map((n) => ({ from: String(n.parentId), to: n.id }));

  const payload: ConceptMapPayload = {
    topic,
    layoutStyle,
    workMode,
    nodes,
    edges,
    wordBank: includeWordBank ? shuffle(missingLabels) : [],
    includeWordBank,
    includeSummaryBox,
    includeSelfEval,
    showAnswerKey,
    answerKey: limited
      .filter((n) => n.type !== 'root')
      .map((n) => ({ label: n.label, missing: missingLabels.includes(n.label) })),
  };

  const activityType =
    (options.activityType as ActivityType | undefined) || ActivityType.KAVRAM_HARITASI;
  const title = `Kavram Haritası: ${topic}`;
  const instruction = `Aşağıdaki kavram haritasını inceleyin. Boş bırakılan düğümleri kavram havuzundan uygun kelimelerle tamamlayın.`;
  const pedagogicalNote =
    'Kavram haritası, bilgiyi hiyerarşik olarak düzenlemeyi ve kavramlar arası ilişkileri görselleştirmeyi destekler. Boş düğümlerde öğrencinin kendi denemesini bekleyin.';
  const targetSkills = ['Kavramsal Organizasyon', 'İlişki Kurma', 'Sözcük Bilgisi'];

  return [
    {
      id: `concept_ultra_${Date.now()}`,
      activityType,
      title,
      instruction,
      difficulty,
      pedagogicalNote,
      targetSkills,
      printProfile: 'worksheet',
      singlePageFit: true,
      settings: { ...options, layoutType, nodeStyle, colorPalette, branchCount: branchCount || nodeLimit - 1 },
      // Kavram haritası düz düğüm/kenar biçimi (legacy + modern rota uyumu)
      nodes,
      edges,
      content: {
        topic,
        nodes,
        edges,
        wordBank: payload.wordBank,
        insight: `Bu infografik, ${topic} konusundaki temel hiyerarşiyi göstermektedir. Sistemi anlamak için en üstteki kavramdan başlayarak dalları takip edebilirsiniz.`,
      },
      conceptMapData: payload,
    },
  ];
};

export default generateOfflineKavramHaritasi;
