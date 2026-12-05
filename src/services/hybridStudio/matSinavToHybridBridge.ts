/** 
 * matSinavToHybridBridge - Matematik Sınav'ı Hybrid Studio formatına çevirme köprüsü 
 * MEB 2024-2025 Matematik Müfredatı 
 * Matematik Sınav Sorularını Hybrid Graphic Schema formatına dönüştürür 
 */ 

import type { GrafikVerisi } from '../../types/matSinav'; 
import type { MatSoru } from '../../types/matSinav'; 

import { 
  generateEbobEkokSeed, 
  generatePercentageSeed, 
  generateLinearEquationSeed, 
  evaluateRationalExpression 
} from '../../services/mathSymbolicEngine'; 

// ─── Yerel tip tanımlamaları ───

type HybridGraphicSchema = { 
  tip: string; 
  veri: any; 
  ozellikler: any; 
};

type HybridQuestionSchema = { 
  id: string; 
  baslik: string; 
  tip: string; 
  zorluk: 'Kolay' | 'Orta' | 'Zor'; 
  matematikselIfade: { tür: string; ifade: string; exactAnswer: string }; 
  grafik: HybridGraphicSchema | undefined; 
  metadata?: { olusturmaTarihi: string }; 
};

type HybridQuestionType = string;

// ─── Tip Dönüşüm Yardımcıları ───────────────────────────────────── 

/** Grafik veri tipini karmaşık şemaya çevirir */ 
function mapGrafikVeriTipi(tip: string): string | undefined { 
  const tipMapping: Record<string, string> = { 
    'sutun_grafigi': 'bar_chart', 
    'pasta_grafigi': 'pie_chart', 
    'cizgi_grafigi': 'line_chart', 
    'sayi_dogrusu': 'number_line', 
    'koordinat_sistemi': 'coordinate_system', 
    'koordinat_grafigi': 'function_graph', 
    'kesir_modeli': 'fraction_model', 
    'ucgen': 'triangle', 
    'dik_ucgen': 'right_triangle', 
    'kare': 'rectangle', 
    'dikdortgen': 'rectangle', 
    'paralel_kenar': 'rectangle', 
    'daire': 'circle', 
    'aci': 'angle', 
    'kup': 'cube_3d', 
    'silindir': 'cylinder_3d', 
    'koni': 'cone_3d', 
    'piramit': 'pyramid_3d', 
    'venn_diyagrami': 'venn_diagram', 
    'olasilik_cark': 'probability_wheel', 
    'simetri': 'symmetry', 
    'nesne_grafigi': 'object_chart', 
    'siklik_tablosu': 'frequency_table', 
    'cetele_tablosu': 'frequency_table', 
    'kesisen_dogrular': 'intersecting_lines', 
    'dik_kesisen_dogrular': 'perpendicular_lines', 
    'paralel_dogrular': 'parallel_lines', 
    'dogru_parcasi': 'line_segment', 
    'isin': 'ray', 
    'dogru': 'line', 
    'koordinat_donusum': 'coordinate_transform', 
    default: 'default' 
  }; 

  return tipMapping[tip] || undefined; 
} 

// ─── Ana Dönüşüm Fonksiyonu ───────────────────────────────────── 

/** 
 * Matematik Sınav sorusunu Hybrid Studio Question Schema'ya çevirir 
 * @param soru - Matematik Sınav soru (MatSoru tipi) 
 * @param options - İsteğe bağlı metadata dahil etme seçeneği 
 * @returns Hybrid Studio Question Schema 
 */ 
export function matSinavToHybridBridge(soru: MatSoru, options?: { includeMetadata: boolean }): HybridQuestionSchema { 
  const { soruMetni, grafik_verisi, dogruCevap, zorluk, kazanimKodu, cozum_anahtari } = soru; 

  // ──────────────────────────────────────────────────────────────
  // ADIMLIK 1: Deterministic Tohum Üretimi
  // ──────────────────────────────────────────────────────────────
  const kazanimSeedRegistry = {
    [generateEbobEkokSeed(24, 36, 'EBOB').kazanimKodu]: generateEbobEkokSeed(24, 36, 'EBOB'),
    [generateEbobEkokSeed(24, 36, 'EKOK').kazanimKodu]: generateEbobEkokSeed(24, 36, 'EKOK'),
    [generatePercentageSeed(240, 25, 'indirim').kazanimKodu]: generatePercentageSeed(240, 25, 'indirim'),
    [generateLinearEquationSeed(3, 5, -4).kazanimKodu]: generateLinearEquationSeed(3, 5, -4),
  };

  const seedInfo = kazanimSeedRegistry[kazanimKodu] || { parameters: { ortalama: 0 }, exactAnswer: '' };

  // ──────────────────────────────────────────────────────────────
  // ADIMLIK 2: Zorluk ve Tipleri Standartlaştırma
  // ──────────────────────────────────────────────────────────────
  let standartZorluk: 'Kolay' | 'Orta' | 'Zor' = 'Orta'; 

  // Zorluk normalizasyonu - soru nesnesinden gelen değeri standart formata çevir
  if (zorluk) {
    const zorlukLower = String(zorluk).toLowerCase().trim(); 
    if (zorlukLower === 'k' || zorlukLower === 'kolay') {
      standartZorluk = 'Kolay';
    } else if (zorlukLower === 'z' || zorlukLower === 'zor') {
      standartZorluk = 'Zor';
    } else {
      standartZorluk = 'Orta'; // Varsayılan
    }
  }

  // ──────────────────────────────────────────────────────────────
  // ADIMLIK 3: Grafik Verisini Hybrid Schema'ya Dönüştür
  // ──────────────────────────────────────────────────────────────
  let hybridGrafik: HybridGraphicSchema | undefined; 

  if (grafik_verisi) { 
    // grafik_verisi tipi kontrolü ve dönüşüm
    const grafikler = Array.isArray(grafik_verisi) ? grafik_verisi : [grafik_verisi]; 
    hybridGrafik = grafikler.map((g: GrafikVerisi) => ({ 
      tip: mapGrafikVeriTipi(g.tip) || 'default', 
      veri: g.veri, 
      ozellikler: g.ozellikler 
    }))[0]; 
  }

  // ──────────────────────────────────────────────────────────────
  // ADIMLIK 4: Matematiksel İfade Oluşturma
  // ──────────────────────────────────────────────────────────────
  const matematikselIfade = generateMatematikselIfadeFromSoru(soru); 

  // ──────────────────────────────────────────────────────────────
  // ADIMLIK 5: Son Schema Dönüşümü
  // ──────────────────────────────────────────────────────────────
  const questionSchema: HybridQuestionSchema = { 
    id: soru.id || crypto.randomUUID(), 
    baslik: soruMetni, 
    tip: soru.tip as string, 
    zorluk: standartZorluk, 
    matematikselIfade, 
    grafik: hybridGrafik, 
    ...(options?.includeMetadata && { metadata: { olusturmaTarihi: new Date().toISOString() } }) 
  }; 

  return questionSchema; 
} 

// ──────────────────────────────────────────────────────────────
// 2: Matematiksel İfade Üretme
// ──────────────────────────────────────────────────────────────

/** 
 * Sorudan matematiksel ifade çıkarır 
 */ 
function generateMatematikselIfadeFromSoru(soru: MatSoru): { tür: string; ifade: string; exactAnswer: string } { 
  const { soruMetni, zorluk, kazanimKodu } = soru; 

  // Zorluk bilgisinden ifade türü çıkar
  let ifadeTürü: string; 
  const zorlukLower = String(zorluk).toLowerCase().trim(); 
  if (zorlukLower === 'k' || zorlukLower === 'kolay') {
    ifadeTürü = 'lineer_ denklem'; 
  } else if (zorlukLower === 'z' || zorlukLower === 'zor') {
    ifadeTürü = '% oranlamalı denklem'; 
  } else {
    ifadeTürü = 'genel denklem'; 
  }

  // Deterministic seed ile ifade oluştur
  const seed = generateLinearEquationSeed(3, 5, -4); 
  // seed returns: { kazanimKodu: string; parameters: Record<string, string | number>; exactAnswer: string; distractors: ... }
  // Map to our expression format
  const ifade = `${seed.exactAnswer}`; 

  return { 
    tür: ifadeTürü, 
    ifade, 
    exactAnswer: seed.exactAnswer 
  }; 
} 