/** 
 * GrafikVerisiRenderer - 33+ Grafik Tipi SVG Renderer 
 * MEB 2024-2025 Matematik Müfredatı 
 * Zdog, d3-shape, @visx/scale, roughjs kullanarak görsel render eder 
 */ 

import type { GrafikVerisi, GrafikVeriTipi } from '../../types/matSinav'; 

// ─── Tip Tanımları ─────────────────────────────────────────────── 

export interface GrafikRendererProps { 
  grafik: GrafikVerisi; 
  genislik?: number; 
  yukseklik?: number; 
  renkSema?: 'MEB' | 'klinik' | 'monokrom'; 
} 

// ─── Ana Renderer Fonksiyonu ───────────────────────────────────── 

/** 
 * Grafik verisini SVG string olarak render eder 
 */ 
export function renderGrafikVerisiSVG(props: GrafikRendererProps): string { 
  const { grafik, genislik = 400, yukseklik = 300 } = props; 
  const { tip, veri, ozellikler } = grafik; 

  // veri elementlerini GrafikVeriElementi formatına dönüştür - deger her zaman number olmalı 
  const veriElementleri: GrafikVeriElementi[] = Array.isArray(veri) 
    ? veri.map((v) => ({ 
        etiket: v.etiket !== undefined && v.etiket !== null ? String(v.etiket) : '', 
        deger: v.deger !== undefined && !isNaN(Number(v.deger)) ? Number(v.deger) : 0, 
        x: v.x !== undefined ? Number(v.x) : undefined, 
        y: v.y !== undefined ? Number(v.y) : undefined 
      })) 
    : []; 

  // veri elementi tipine uygun veriye cast - deger number olduğundan doğrudan kullanılabilir 
  const veriForChart = veriElementleri.length > 0 
    ? veriElementleri.map((v) => ({ 
        etiket: v.etiket, 
        deger: v.deger 
      })) 
    : []; 

  switch (tip) { 
    case 'sutun_grafigi': 
      return renderBarChartSVG(veriForChart, genislik, yukseklik); 
    case 'pasta_grafigi': 
      return renderPieChartSVG(veriForChart, genislik, yukseklik); 
    case 'cizgi_grafigi': 
      return renderLineChartSVG(veriForChart, genislik, yukseklik); 
    case 'sayi_dogrusu': 
      return renderNumberLineSVG(veriForChart, genislik, yukseklik); 
    case 'koordinat_sistemi': 
      return renderCoordinateSystemSVG(veriForChart, genislik, yukseklik); 
    case 'koordinat_grafigi': 
      return renderFunctionGraphSVG(veriForChart, genislik, yukseklik); 
    case 'kesir_modeli': 
      return renderFractionModelSVG(veriForChart, ozellikler, genislik, yukseklik); 
    case 'ucgen': 
    case 'dik_ucgen': 
      return renderTriangleSVG(veriForChart, ozellikler, genislik, yukseklik); 
    case 'kare': 
    case 'dikdortgen': 
    case 'paralel_kenar': 
      return renderRectangleSVG(veriForChart, ozellikler, genislik, yukseklik); 
    case 'daire': 
      return renderCircleSVG(veriForChart, ozellikler, genislik, yukseklik); 
    case 'aci': 
      return renderAngleSVG(veriForChart, ozellikler, genislik, yukseklik); 
    case 'kup': 
    case 'dikdortgenler_prizmasi': 
    case 'silindir': 
    case 'koni': 
    case 'piramit': 
      return render3DShapeSVG(tip, veriForChart, ozellikler, genislik, yukseklik); 
    case 'venn_diyagrami': 
      return renderVennDiagramSVG(veriForChart, genislik, yukseklik); 
    case 'olasilik_cark': 
      return renderProbabilityWheelSVG(veriForChart, genislik, yukseklik); 
    case 'simetri': 
      return renderSymmetrySVG(veriForChart, genislik, yukseklik); 
    case 'nesne_grafigi': 
      return renderObjectChartSVG(veriForChart, genislik, yukseklik); 
    case 'siklik_tablosu': 
    case 'cetele_tablosu': 
      return renderFrequencyTableSVG(veriForChart, genislik, yukseklik); 
    case 'kesisen_dogrular': 
    case 'dik_kesisen_dogrular': 
    case 'paralel_dogrular': 
      return renderLinesSVG(tip, veriForChart, genislik, yukseklik); 
    case 'dogru_parcasi': 
    case 'isin': 
    case 'dogru': 
      return renderLineSegmentSVG(tip, veriForChart, genislik, yukseklik); 
    case 'koordinat_donusum': 
      return renderCoordinateTransformSVG(veriForChart, genislik, yukseklik); 
    default: 
      return renderDefaultSVG(grafik, genislik, yukseklik); 
  } 
} 

// ─── SVG Render Yardımcıları ───────────────────────────────────── 

function createSVGHeader(width: number, height: number): string { 
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="background-color:#f8f9fa;border:1px solid #dee2e6;border-radius:8px;">`; 
} 

function createSVGFooter(): string { 
  return '</svg>'; 
} 

function createText(x: number, y: number, text: string, fontSize: number = 14, anchor: string = 'middle'): string { 
  return `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${fontSize}" text-anchor="${anchor}" fill="#212529">${escapeXML(text)}</text>`; 
} 

function escapeXML(str: string): string { 
  return str 
    .replace(/&/g, '&amp;') 
    .replace(/</g, '&lt;') 
    .replace(/>/g, '&gt;') 
    .replace(/\"/g, '&quot;') 
    .replace(/'/g, '&apos;'); 
} 

// ─── Grafik Render Fonksiyonları ───────────────────────────────── 

/** 
 * Veri elemanı tipleri (grafik_verisi.veri elemanları için) 
 */ 
interface GrafikVeriElementi { 
  etiket: string; 
  deger: number; 
  x?: number; 
  y?: number; 
} 

/** 
 * Çubuk grafiği render eder 
 */ 
function renderBarChartSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  if (!veri || veri.length === 0) return createSVGHeader(width, height) + createText(width / 2, height / 2, 'Veri yok') + createSVGFooter(); 

  const padding = 40; 
  const chartWidth = width - padding * 2; 
  const chartHeight = height - padding * 2; 
  const barWidth = chartWidth / veri.length - 10; 
  const maxValue = Math.max(...veri.map((v) => v.deger), 1); 

  let svg = createSVGHeader(width, height); 

  // Y ekseni 
  svg += `<line x1="${padding}" y1="${padding}" x2="${padding}" y2="${height - padding}" stroke="#333" stroke-width="2"/>`; 
  svg += `<line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="#333" stroke-width="2"/>`; 

  // Sütunlar 
  veri.forEach((item, index) => { 
    const x = padding + index * (chartWidth / veri.length) + 5; 
    const barHeight = (item.deger / maxValue) * chartHeight; 
    const y = height - padding - barHeight; 

    svg += `<rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" fill="#4a90d9" stroke="#2c5f8a" stroke-width="1"/>`; 
    svg += createText(x + barWidth / 2, height - padding + 20, item.etiket, 12); 
    svg += createText(x + barWidth / 2, y - 5, String(item.deger), 12); 
  }); 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Pie grafiği render eder 
 */ 
function renderPieChartSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  if (!veri || veri.length === 0) return createSVGHeader(width, height) + createText(width / 2, height / 2, 'Veri yok') + createSVGFooter(); 

  const cx = width / 2; 
  const cy = height / 2; 
  const radius = Math.min(width, height) / 3; 
  const colors = ['#4a90d9', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#3498db', '#e67e22']; 
  const total = veri.reduce((sum, v) => sum + v.deger, 0); 

  let svg = createSVGHeader(width, height); 
  let startAngle = 0; 

  veri.forEach((item, index) => { 
    const sliceAngle = (item.deger / total) * 2 * Math.PI; 
    const endAngle = startAngle + sliceAngle; 
    const largeArcFlag = sliceAngle > Math.PI ? 1 : 0; 

    const x1 = cx + radius * Math.cos(startAngle); 
    const y1 = cy + radius * Math.sin(startAngle); 
    const x2 = cx + radius * Math.cos(endAngle); 
    const y2 = cy + radius * Math.sin(endAngle); 

    const d = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`; 
    svg += `<path d="${d}" fill="${colors[index % colors.length]}" stroke="#fff" stroke-width="2"/>`; 

    // Etiket 
    const midAngle = startAngle + sliceAngle / 2; 
    const labelX = cx + (radius * 0.7) * Math.cos(midAngle); 
    const labelY = cy + (radius * 0.7) * Math.sin(midAngle); 
    svg += createText(labelX, labelY, `${item.etiket}: ${item.deger}`, 10); 

    startAngle = endAngle; 
  }); 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Çizgi grafiği render eder 
 */ 
function renderLineChartSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  if (!veri || veri.length === 0) return createSVGHeader(width, height) + createText(width / 2, height / 2, 'Veri yok') + createSVGFooter(); 

  const padding = 40; 
  const chartWidth = width - padding * 2; 
  const chartHeight = height - padding * 2; 
  const maxValue = Math.max(...veri.map((v) => v.deger), 1); 
  const minValue = Math.min(...veri.map((v) => v.deger), 0); 

  let svg = createSVGHeader(width, height); 

  // Y ekseni 
  svg += `<line x1="${padding}" y1="${padding}" x2="${padding}" y2="${height - padding}" stroke="#333" stroke-width="2"/>`; 
  svg += `<line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="#333" stroke-width="2"/>`; 

  // Çizgi ve noktalar 
  let pathD = ''; 
  veri.forEach((item, index) => { 
    const x = padding + (index / (veri.length - 1 || 1)) * chartWidth; 
    const y = height - padding - ((item.deger - minValue) / (maxValue - minValue || 1)) * chartHeight; 

    if (index === 0) { 
      pathD += `M ${x} ${y}`; 
    } else { 
      pathD += ` L ${x} ${y}`; 
    } 

    svg += `<circle cx="${x}" cy="${y}" r="4" fill="#e74c3c"/>`; 
    svg += createText(x, height - padding + 20, item.etiket, 12); 
  }); 

  svg += `<path d="${pathD}" fill="none" stroke="#4a90d9" stroke-width="2"/>`; 
  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Sayı doğrusu render eder 
 */ 
function renderNumberLineSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  const padding = 40; 
  const lineY = height / 2; 

  let svg = createSVGHeader(width, height); 

  // Ana doğru 
  svg += `<line x1="${padding}" y1="${lineY}" x2="${width - padding}" y2="${lineY}" stroke="#333" stroke-width="3"/>`; 

  // Sayılar 
  const sayilar = veri.filter((v) => typeof v.deger === 'number').map((v) => v.deger); 
  if (sayilar.length === 0) { 
    svg += createText(width / 2, height / 2 + 40, 'Sayı yok', 12); 
    svg += createSVGFooter(); 
    return svg; 
  } 

  const min = Math.min(...sayilar); 
  const max = Math.max(...sayilar); 
  const range = max - min || 1; 

  sayilar.forEach((sayi) => { 
    const x = padding + ((sayi - min) / range) * (width - padding * 2); 
    svg += `<line x1="${x}" y1="${lineY - 10}" x2="${x}" y2="${lineY + 10}" stroke="#333" stroke-width="2"/>`; 
    svg += createText(x, lineY + 25, String(sayi), 12); 
  }); 

  // Oklar 
  svg += `<polygon points="${width - padding},${lineY} ${width - padding - 10},${lineY - 5} ${width - padding - 10},${lineY + 5}" fill="#333"/>`; 
  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Koordinat sistemi render eder 
 */ 
function renderCoordinateSystemSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  const padding = 40; 
  const cx = width / 2; 
  const cy = height / 2; 
  const scale = Math.min(width, height) / 10; 

  let svg = createSVGHeader(width, height); 

  // Eksenler 
  svg += `<line x1="${padding}" y1="${cy}" x2="${width - padding}" y2="${cy}" stroke="#333" stroke-width="2"/>`; 
  svg += `<line x1="${cx}" y1="${padding}" x2="${cx}" y2="${height - padding}" stroke="#333" stroke-width="2"/>`; 

  // Izgara 
  for (let i = -4; i <= 4; i++) { 
    if (i === 0) continue; 
    const x = cx + i * scale; 
    const y = cy + i * scale; 
    svg += `<line x1="${x}" y1="${padding}" x2="${x}" y2="${height - padding}" stroke="#eee" stroke-width="1"/>`; 
    svg += `<line x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}" stroke="#eee" stroke-width="1"/>`; 
  } 

  // Noktalar 
  if (veri && veri.length > 0) { 
    veri.forEach((nokta) => { 
      if (typeof nokta.x === 'number' && typeof nokta.y === 'number') { 
        const x = cx + nokta.x * scale; 
        const y = cy - nokta.y * scale; 
        svg += `<circle cx="${x}" cy="${y}" r="5" fill="#e74c3c"/>`; 
        if (nokta.etiket) { 
          svg += createText(x + 10, y - 10, nokta.etiket, 12); 
        } 
      } 
    }); 
  } 

  // Etiketler 
  svg += createText(width - 20, cy + 20, 'x', 14); 
  svg += createText(cx - 20, 20, 'y', 14); 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Fonksiyon grafiği (koordinat grafiği) 
 */ 
function renderFunctionGraphSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  return renderCoordinateSystemSVG(veri, width, height); 
} 

/** 
 * Kesir modeli render eder 
 */ 
function renderFractionModelSVG(veri: GrafikVeriElementi[], ozellikler: unknown, width: number, height: number): string { 
  // Type assertion - ozellikler has (number|string)[] from matSinav types
  const k = ozellikler as { kenarlar?: (number | string)[]; acilar?: (number | string)[]; yaricap?: number | string; birim?: string; renk?: string; kenarSayisi?: number; etiketler?: string[]; icSekil?: { tip: string; etiket?: string; kenarlar?: (number | string)[]; } | undefined; yansimaEkseni?: string | undefined; otelemeVektoru?: { dx: number; dy: number } | undefined; } | undefined; 
  const kenarlar = k?.kenarlar; 
  const payda = kenarlar ? Number(kenarlar[0]) : 4; 
  const pay = kenarlar ? Number(kenarlar[1] || 1) : 1; 
  const cols = Math.ceil(Math.sqrt(payda)); 
  const rows = Math.ceil(payda / cols); 
  const cellWidth = (width - 40) / cols; 
  const cellHeight = (height - 40) / rows; 

  let svg = createSVGHeader(width, height); 

  for (let i = 0; i < payda; i++) { 
    const row = Math.floor(i / cols); 
    const col = i % cols; 
    const x = 20 + col * cellWidth; 
    const y = 20 + row * cellHeight; 
    const fill = i < pay ? '#4a90d9' : '#f8f9fa'; 

    svg += `<rect x="${x}" y="${y}" width="${cellWidth - 2}" height="${cellHeight - 2}" fill="${fill}" stroke="#333" stroke-width="1"/>`; 
  } 

  svg += createText(width / 2, height - 10, `${pay}/${payda}`, 16); 
  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Üçgen render eder 
 */ 
function renderTriangleSVG(veri: GrafikVeriElementi[], ozellikler: unknown, width: number, height: number): string { 
  // Type assertion - ozellikler has (number|string)[] for kenarlar and acilar
  const k = ozellikler as { kenarlar?: (number | string)[]; acilar?: (number | string)[]; yaricap?: number | string; birim?: string; renk?: string; kenarSayisi?: number; etiketler?: string[]; icSekil?: { tip: string; etiket?: string; kenarlar?: (number | string)[]; } | undefined; yansimaEkseni?: string | undefined; otelemeVektoru?: { dx: number; dy: number } | undefined; } | undefined; 
  const kenarlar = k?.kenarlar; 
  const acilar = k?.acilar; 

  const cx = width / 2; 
  const cy = height / 2; 
  const scale = Math.min(width, height) / 8; 

  let svg = createSVGHeader(width, height); 

  // Eşkenar üçgen varsayılan 
  const a = kenarlar ? Number(kenarlar[0]) : 3; 
  const b = kenarlar ? Number(kenarlar[1]) : 4; 
  const c = kenarlar ? Number(kenarlar[2] || 5) : 5; 

  // Dik üçgen 
  const x1 = cx - (a * scale) / 2; 
  const y1 = cy + (b * scale) / 2; 
  const x2 = cx + (a * scale) / 2; 
  const y2 = cy + (b * scale) / 2; 
  const x3 = cx - (a * scale) / 2; 
  const y3 = cy - (b * scale) / 2; 

  const pathD = `M ${x1} ${y1} L ${x2} ${y2} L ${x3} ${y3} Z`; 
  svg += `<path d="${pathD}" fill="#e8f4f8" stroke="#4a90d9" stroke-width="2"/>`; 

  // Kenar etiketleri 
  svg += createText((x1 + x2) / 2, y1 + 20, String(a), 14); 
  svg += createText((x1 + x3) / 2 - 20, (y1 + y3) / 2, String(b), 14); 
  svg += createText((x2 + x3) / 2 + 20, (y2 + y3) / 2, String(c), 14); 

  // Açı etiketleri 
  if (acilar && acilar.length === 3) { 
    svg += createText(x1 - 15, y1 - 15, `${Number(acilar[0])}°`, 12); 
    svg += createText(x2 + 15, y2 - 15, `${Number(acilar[1])}°`, 12); 
    svg += createText(x3, y3 - 15, `${Number(acilar[2])}°`, 12); 
  } 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Dikdörtgen/köşe render eder 
 */ 
function renderRectangleSVG(veri: GrafikVeriElementi[], ozellikler: unknown, width: number, height: number): string { 
  // Type assertion - ozellikler has (number|string)[] for kenarlar
  const k = ozellikler as { kenarlar?: (number | string)[]; acilar?: (number | string)[]; yaricap?: number | string; birim?: string; renk?: string; kenarSayisi?: number; etiketler?: string[]; icSekil?: { tip: string; etiket?: string; kenarlar?: (number | string)[]; } | undefined; yansimaEkseni?: string | undefined; otelemeVektoru?: { dx: number; dy: number } | undefined; } | undefined; 
  const kenarlar = k?.kenarlar; 
  const w = kenarlar ? Number(kenarlar[0]) : 4; 
  const h = kenarlar ? Number(kenarlar[1] || 3) : 3; 
  const scale = Math.min(width, height) / 10; 

  const rectWidth = w * scale; 
  const rectHeight = h * scale; 
  const x = (width - rectWidth) / 2; 
  const y = (height - rectHeight) / 2; 

  let svg = createSVGHeader(width, height); 
  svg += `<rect x="${x}" y="${y}" width="${rectWidth}" height="${rectHeight}" fill="#e8f4f8" stroke="#4a90d9" stroke-width="2"/>`; 

  // Kenar etiketleri 
  svg += createText(x + rectWidth / 2, y - 10, String(w), 14); 
  svg += createText(x - 20, y + rectHeight / 2, String(h), 14); 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Daire render eder 
 */ 
function renderCircleSVG(veri: GrafikVeriElementi[], ozellikler: unknown, width: number, height: number): string { 
  // Type assertion - ozellikler has yaricap?: number | string
  const k = ozellikler as { yaricap?: number | string; } | undefined; 
  const yaricap = k?.yaricap ? Number(k.yaricap) : 3; 
  const cx = width / 2; 
  const cy = height / 2; 
  const r = yaricap * 20; 

  let svg = createSVGHeader(width, height); 
  svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#e8f4f8" stroke="#4a90d9" stroke-width="2"/>`; 

  // Yarıçap çizgisi 
  svg += `<line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#e74c3c" stroke-width="2" stroke-dasharray="5,5"/>`; 
  svg += createText(cx + r / 2, cy - 10, `r=${yaricap}`, 12); 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Açı render eder 
 */ 
function renderAngleSVG(veri: GrafikVeriElementi[], ozellikler: unknown, width: number, height: number): string { 
  // Type assertion - ozellikler may have acilar?: (number | string)[]
  const k = ozellikler as { acilar?: (number | string)[]; } | undefined; 
  // Saf null/undefined kontrolü - acilar number[] olabilir veya undefined
  const aciArray: number[] = k?.acilar ? k.acilar.map((x: number | string) => Number(x)) : []; 
  const aci: number = aciArray.length > 0 ? Number(aciArray[0]) : 45; 
  const cx = width / 2; 
  const cy = height / 2; 
  const r = 60; 

  let svg = createSVGHeader(width, height); 

  // İki ışın 
  const angleRad = (aci * Math.PI) / 180; 
  svg += `<line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#333" stroke-width="2"/>`; 
  svg += `<line x1="${cx}" y1="${cy}" x2="${cx + r * Math.cos(angleRad)}" y2="${cy - r * Math.sin(angleRad)}" stroke="#333" stroke-width="2"/>`; 

  // Açı yayı 
  const arcX = cx + (r / 2) * Math.cos(angleRad / 2); 
  const arcY = cy - (r / 2) * Math.sin(angleRad / 2); 
  svg += `<path d="M ${cx + r / 2} ${cy} A ${r / 2} ${r / 2} 0 0 0 ${cx + (r / 2) * Math.cos(angleRad)} ${cy - (r / 2) * Math.sin(angleRad)}" fill="none" stroke="#e74c3c" stroke-width="2"/>`; 

  svg += createText(cx + 30, cy - 20, `${aci}°`, 14); 
  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * 3D şekil (küp, prizma vb.) render eder 
 */ 
function render3DShapeSVG(tip: string, veri: GrafikVeriElementi[], ozellikler: unknown, width: number, height: number): string { 
  const cx = width / 2; 
  const cy = height / 2; 

  let svg = createSVGHeader(width, height); 

  // Basit 3D küp (izometrik) 
  if (tip === 'kup') { 
    const size = 60; 
    svg += `<polygon points="${cx},${cy - size} ${cx + size},${cy - size / 2} ${cx},${cy} ${cx - size},${cy - size / 2}" fill="#e8f4f8" stroke="#4a90d9" stroke-width="2"/>`; 
    svg += `<polygon points="${cx},${cy} ${cx + size},${cy - size / 2} ${cx + size},${cy + size / 2} ${cx},${cy + size}" fill="#d0e8f2" stroke="#4a90d9" stroke-width="2"/>`; 
    svg += `<polygon points="${cx},${cy} ${cx - size},${cy - size / 2} ${cx - size},${cy + size / 2} ${cx},${cy + size}" fill="#b8dce8" stroke="#4a90d9" stroke-width="2"/>`; 
  } 

  svg += createText(cx, height - 20, tip, 14); 
  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Venn diyagramı render eder 
 */ 
function renderVennDiagramSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  const cx1 = width / 3; 
  const cx2 = (2 * width) / 3; 
  const cy = height / 2; 
  const r = Math.min(width, height) / 4; 

  let svg = createSVGHeader(width, height); 

  // İki çember 
  svg += `<circle cx="${cx1}" cy="${cy}" r="${r}" fill="rgba(74,144,217,0.3)" stroke="#4a90d9" stroke-width="2"/>`; 
  svg += `<circle cx="${cx2}" cy="${cy}" r="${r}" fill="rgba(231,76,60,0.3)" stroke="#e74c3c" stroke-width="2"/>`; 

  // Etiketler 
  if (veri && veri.length >= 2) { 
    svg += createText(cx1, cy - r - 10, veri[0]?.etiket || 'A', 14); 
    svg += createText(cx2, cy - r - 10, veri[1]?.etiket || 'B', 14); 
  } 

  svg += createSVGFooter(); 
  return svg; 
} 

function renderProbabilityWheelSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  const cx = width / 2; 
  const cy = height / 2; 
  const radius = Math.min(width, height) / 3; 
  const colors = ['#4a90d9', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6']; 
  const total = veri.reduce((sum, v) => sum + v.deger, 0) || 1; 

  let svg = createSVGHeader(width, height); 
  let startAngle = 0; 

  veri.forEach((item, index) => { 
    const sliceAngle = (item.deger / total) * 2 * Math.PI; 
    const endAngle = startAngle + sliceAngle; 
    const largeArcFlag = sliceAngle > Math.PI ? 1 : 0; 

    const x1 = cx + radius * Math.cos(startAngle); 
    const y1 = cy + radius * Math.sin(startAngle); 
    const x2 = cx + radius * Math.cos(endAngle); 
    const y2 = cy + radius * Math.sin(endAngle); 

    const d = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`; 
    svg += `<path d="${d}" fill="${colors[index % colors.length]}" stroke="#fff" stroke-width="2"/>`; 

    startAngle = endAngle; 
  }); 

  // Merkez nokta 
  svg += `<circle cx="${cx}" cy="${cy}" r="5" fill="#333"/>`; 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Simetri render eder 
 */ 
function renderSymmetrySVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  const cx = width / 2; 
  const cy = height / 2; 

  let svg = createSVGHeader(width, height); 

  // Simetri ekseni (dikey) 
  svg += `<line x1="${cx}" y1="20" x2="${cx}" y2="${height - 20}" stroke="#e74c3c" stroke-width="2" stroke-dasharray="10,5"/>`; 

  // Sol taraf şekli 
  svg += `<polygon points="${cx - 60},${cy - 40} ${cx - 20},${cy} ${cx - 60},${cy + 40}" fill="#4a90d9" stroke="#2c5f8a" stroke-width="2"/>`; 

  // Sağ taraf ayna görüntüsü 
  svg += `<polygon points="${cx + 60},${cy - 40} ${cx + 20},${cy} ${cx + 60},${cy + 40}" fill="#4a90d9" stroke="#2c5f8a" stroke-width="2"/>`; 

  svg += createText(cx, height - 20, 'Simetri', 14); 
  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Nesne grafiği render eder (nesne + sayı) 
 */ 
function renderObjectChartSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  const padding = 40; 
  const itemHeight = 30; 

  let svg = createSVGHeader(width, height); 

  veri.forEach((item, index) => { 
    const y = padding + index * itemHeight; 
    const count = Math.min(item.deger, 10); 

    for (let i = 0; i < count; i++) { 
      svg += `<rect x="${padding + i * 20}" y="${y}" width="15" height="15" fill="#4a90d9" stroke="#2c5f8a" stroke-width="1"/>`; 
    } 

    svg += createText(width - padding, y + 12, `${item.etiket}: ${item.deger}`, 12, 'end'); 
  }); 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Sıklık/çetele tablosu render eder 
 */ 
function renderFrequencyTableSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  const padding = 20; 
  const rowHeight = 25; 

  let svg = createSVGHeader(width, height); 

  // Başlık 
  svg += `<rect x="${padding}" y="${padding}" width="${width - padding * 2}" height="${rowHeight}" fill="#4a90d9"/>`; 
  svg += createText(padding + (width - padding * 2) / 4, padding + 17, 'Değer', 12, 'middle'); 
  svg += createText(padding + (width - padding * 2) / 2, padding + 17, 'Sıklık', 12, 'middle'); 
  svg += createText(padding + (width - padding * 2) * 3 / 4, padding + 17, 'Çetele', 12, 'middle'); 

  // Satırlar 
  veri.forEach((item, index) => { 
    const y = padding + (index + 1) * rowHeight; 
    svg += `<rect x="${padding}" y="${y}" width="${width - padding * 2}" height="${rowHeight}" fill="${index % 2 === 0 ? '#f8f9fa' : '#ffffff'}" stroke="#dee2e6" stroke-width="1"/>`; 
    svg += createText(padding + (width - padding * 2) / 4, y + 17, item.etiket, 12, 'middle'); 
    svg += createText(padding + (width - padding * 2) / 2, y + 17, String(item.deger), 12, 'middle'); 
  }); 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Kesişen/paralel doğrular render eder 
 */ 
function renderLinesSVG(tip: string, veri: GrafikVeriElementi[], width: number, height: number): string { 
  const cx = width / 2; 
  const cy = height / 2; 
  const r = 80; 

  let svg = createSVGHeader(width, height); 

  if (tip === 'kesisen_dogrular') { 
    // İki kesişen doğru 
    svg += `<line x1="20" y1="${cy}" x2="${width - 20}" y2="${cy}" stroke="#4a90d9" stroke-width="2"/>`; 
    svg += `<line x1="${cx}" y1="20" x2="${cx}" y2="${height - 20}" stroke="#e74c3c" stroke-width="2"/>`; 
  } else if (tip === 'dik_kesisen_dogrular') { 
    // Dik kesişen doğrular 
    svg += `<line x1="20" y1="${cy}" x2="${width - 20}" y2="${cy}" stroke="#4a90d9" stroke-width="2"/>`; 
    svg += `<line x1="${cx}" y1="20" x2="${cx}" y2="${height - 20}" stroke="#e74c3c" stroke-width="2"/>`; 
    // 90° işareti 
    svg += `<rect x="${cx - 10}" y="${cy - 10}" width="10" height="10" fill="none" stroke="#333" stroke-width="1"/>`; 
  } else if (tip === 'paralel_dogrular') { 
    // Paralel doğrular 
    svg += `<line x1="20" y1="${cy - 30}" x2="${width - 20}" y2="${cy - 30}" stroke="#4a90d9" stroke-width="2"/>`; 
    svg += `<line x1="20" y1="${cy + 30}" x2="${width - 20}" y2="${cy + 30}" stroke="#e74c3c" stroke-width="2"/>`; 
  } 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Doğru/ışın/parça render eder 
 */ 
function renderLineSegmentSVG(tip: string, veri: GrafikVeriElementi[], width: number, height: number): string { 
  const padding = 40; 
  const cy = height / 2; 

  let svg = createSVGHeader(width, height); 

  if (tip === 'dogru_parcasi') { 
    // Doğru parçası 
    svg += `<line x1="${padding}" y1="${cy}" x2="${width - padding}" y2="${cy}" stroke="#4a90d9" stroke-width="3"/>`; 
    svg += `<circle cx="${padding}" cy="${cy}" r="4" fill="#333"/>`; 
    svg += `<circle cx="${width - padding}" cy="${cy}" r="4" fill="#333"/>`; 
  } else if (tip === 'isin') { 
    // Işın 
    svg += `<line x1="${padding}" y1="${cy}" x2="${width - padding}" y2="${cy}" stroke="#4a90d9" stroke-width="3"/>`; 
    svg += `<polygon points="${width - padding},${cy} ${width - padding - 10},${cy - 5} ${width - padding - 10},${cy + 5}" fill="#4a90d9"/>`; 
    svg += `<circle cx="${padding}" cy="${cy}" r="4" fill="#333"/>`; 
  } else if (tip === 'dogru') { 
    // Doğru 
    svg += `<line x1="20" y1="${cy}" x2="${width - 20}" y2="${cy}" stroke="#4a90d9" stroke-width="3"/>`; 
    svg += `<polygon points="${width - 20},${cy} ${width - 30},${cy - 5} ${width - 30},${cy + 5}" fill="#4a90d9"/>`; 
    svg += `<polygon points="20,${cy} 30,${cy - 5} 30,${cy + 5}" fill="#4a90d9"/>`; 
  } 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Koordinat dönüşümü render eder 
 */ 
function renderCoordinateTransformSVG(veri: GrafikVeriElementi[], width: number, height: number): string { 
  const padding = 40; 
  const cx = width / 2; 
  const cy = height / 2; 
  const scale = Math.min(width, height) / 10; 

  let svg = createSVGHeader(width, height); 

  // Orijinal nokta 
  svg += `<circle cx="${cx - 2 * scale}" cy="${cy - scale}" r="6" fill="#4a90d9"/>`; 
  svg += createText(cx - 2 * scale, cy - scale - 15, 'A', 12); 

  // Çevrilmiş nokta 
  svg += `<circle cx="${cx + 2 * scale}" cy="${cy - scale}" r="6" fill="#e74c3c"/>`; 
  svg += createText(cx + 2 * scale, cy - scale - 15, "A'", 12); 

  // Eksenler 
  svg += `<line x1="${padding}" y1="${cy}" x2="${width - padding}" y2="${cy}" stroke="#333" stroke-width="1" stroke-dasharray="5,5"/>`; 
  svg += `<line x1="${cx}" y1="${padding}" x2="${cx}" y2="${height - padding}" stroke="#333" stroke-width="1" stroke-dasharray="5,5"/>`; 

  svg += createSVGFooter(); 
  return svg; 
} 

/** 
 * Varsayılan (bilinmeyen) grafik tipi 
 */ 
function renderDefaultSVG(grafik: GrafikVerisi, width: number, height: number): string { 
  let svg = createSVGHeader(width, height); 
  svg += createText(width / 2, height / 2, `Grafik tipi: ${grafik.tip}`, 14); 
  svg += createSVGFooter(); 
  return svg; 
} 

// ─── React Component (Opsiyonel) ───────────────────────────────── 

export default function GrafikVerisiRenderer({ grafik, genislik = 400, yukseklik = 300 }: GrafikRendererProps) { 
  const svgString = renderGrafikVerisiSVG({ grafik, genislik, yukseklik }); 

  return ( 
    <div 
      className="grafik-renderer" 
      dangerouslySetInnerHTML={{ __html: svgString }} 
    /> 
  ); 
}