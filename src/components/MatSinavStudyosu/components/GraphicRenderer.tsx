/**
 * GraphicRenderer — HD Kalite Matematik Görsel Motoru
 *
 * Desteklenen 33 tip:
 *   Veri:      siklik_tablosu · cetele_tablosu · sutun_grafigi · nesne_grafigi · pasta_grafigi · cizgi_grafigi
 *   Geometri:  ucgen · dik_ucgen · kare · dikdortgen · paralel_kenar · cokgen · daire
 *              dogru_parcasi · isin · dogru · aci · simetri
 *              kesisen_dogrular · dik_kesisen_dogrular · paralel_dogrular
 *   3D Geometri: kup · silindir · koni · piramit · dikdortgenler_prizmasi
 *   Analitik:  koordinat_sistemi · koordinat_grafigi · koordinat_donusum · sayi_dogrusu
 *   Kavramsal: kesir_modeli · venn_diyagrami · olaslik_cark
 *
 * Tasarım: Lexend font · gradient fills · drop-shadow filtresi · yüksek kontrast
 *
 * parseGeometryVeri(): AI'ın veri[] dizisini köşe/kenar/açı verilerine parse eder.
 * normalizeTip(): Türkçe karakterli tip isimlerini normalleştirir (ğ→g vb.)
 */

import React from 'react';
import type { GrafikVerisi, GrafikVeriOgesi } from '../../../types/matSinav';

// ── Geometry Veri Parser ─────────────────────────────────────────────────────
// AI, geometrik şekil verilerini veri[] dizisinde döndürür. Bu parser,
// "A Köşesi", "AB Kenarı", "B Açısı" gibi etiketleri yapısal veriye dönüştürür.

interface ParsedGeometry {
    vertexLabels: string[];   // ["A","B","C"]
    edgeLengths: (number | string)[];    // [8, 6, 10] veya ["(4x + 8)", "(x + 2)"]
    edgeLabels: string[];     // ["AB","BC","AC"]
    angles: (number | string)[];         // [90, 45]
    angleLabels: string[];    // ["B","A"]
    unit: string;             // "cm" | "m" | ""
    radius?: number | string; // yarıçap
}

function parseGeometryVeri(veri: GrafikVeriOgesi[]): ParsedGeometry {
    const vertexLabels: string[] = [];
    const edgeLengths: (number | string)[] = [];
    const edgeLabels: string[] = [];
    const angles: (number | string)[] = [];
    const angleLabels: string[] = [];
    let radius: number | string | undefined;
    const unitCounts: Record<string, number> = {};

    for (const item of veri) {
        const label = item.etiket || '';
        const labelL = label.toLowerCase();

        // Köşe / vertex: "A Köşesi", "B Noktası", "A köşesi" veya tek büyük harf
        if (labelL.includes('köşe') || labelL.includes('kose') || labelL.includes('nokta')) {
            const letter = label.match(/^([A-ZÇĞIİÖŞÜ])/)?.[1];
            if (letter && !vertexLabels.includes(letter)) vertexLabels.push(letter);
        } else if (/^[A-ZÇĞIİÖŞÜ]$/.test(label.trim())) {
            if (!vertexLabels.includes(label.trim())) vertexLabels.push(label.trim());
        }

        // Değer kontrolü: null, undefined, "null" vb. ayıkla
        let resolvedVal: number | string | undefined;
        if (item.deger !== undefined && item.deger !== null) {
            const strVal = String(item.deger).trim();
            if (strVal !== '' && strVal.toLowerCase() !== 'null' && strVal.toLowerCase() !== 'undefined' && strVal !== 'nan') {
                resolvedVal = item.deger;
            }
        }
        // Eğer deger null veya tanımsızsa, etiketten çıkar (örn: "Uzun Kenar: (4x + 8)" veya "AB = 8")
        if (resolvedVal === undefined) {
            const matchVal = label.match(/[:=]\s*(.+)$/)?.[1]?.trim();
            if (matchVal && matchVal.toLowerCase() !== 'null' && matchVal.toLowerCase() !== 'undefined') {
                resolvedVal = matchVal;
            }
        }

        // Kenar / edge: "AB Kenarı", "BC kenar", "uzunluk", "uzun kenar", "kısa kenar"
        if ((labelL.includes('kenar') || labelL.includes('uzunluk')) && resolvedVal !== undefined) {
            edgeLengths.push(resolvedVal);
            const edgeLbl = label.match(/^([A-ZÇĞIİÖŞÜ]{1,3})/)?.[1] || '';
            edgeLabels.push(edgeLbl);
            if (item.birim) unitCounts[item.birim] = (unitCounts[item.birim] ?? 0) + 1;
        }

        // Yarıçap: "Yarıçap", "yaricap", "r = 5"
        if ((labelL.includes('yarıçap') || labelL.includes('yaricap') || /^r\s*[:=]/.test(labelL)) && resolvedVal !== undefined) {
            radius = resolvedVal;
            if (item.birim) unitCounts[item.birim] = (unitCounts[item.birim] ?? 0) + 1;
        }

        // Açı / angle: "B Açısı", "ABC açısı"
        if ((labelL.includes('açı') || labelL.includes('aci') || labelL.includes('angle')) && resolvedVal !== undefined) {
            angles.push(resolvedVal);
            const angleLbl = label.match(/^([A-ZÇĞIİÖŞÜ]+)/)?.[1] || '';
            angleLabels.push(angleLbl);
        }
    }

    // En çok kullanılan birimi seç
    const unit = Object.entries(unitCounts).sort(([, a], [, b]) => b - a)[0]?.[0] ?? '';

    return { vertexLabels, edgeLengths, edgeLabels, angles, angleLabels, unit, radius };
}

// ── Tip İsmi Normalizer ──────────────────────────────────────────────────────
// AI bazen Türkçe karakterli tip ismi döndürür: 'sutun_grafiği' → 'sutun_grafigi'
function normalizeTip(tip: string): string {
    return tip
        .replace(/ğ/g, 'g')
        .replace(/Ğ/g, 'G')
        .replace(/ı/g, 'i')
        .replace(/İ/g, 'I');
}

// ── Ortak yardımcılar ────────────────────────────────────────────────────────

/**
 * Kenar/ölçü değerini birimle birlikte formatlar.
 * 'null', 'undefined', null, undefined veya NaN değerlerini KESİNLİKLE boş dize ('') olarak temizler.
 */
function formatWithUnit(value: number | string | null | undefined, unit?: string): string {
    if (value === null || value === undefined) return '';
    const s = String(value).trim();
    if (s === '' || s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined' || s === 'NaN') {
        return '';
    }
    if (!unit) return s;
    const cleanUnit = unit.trim();
    if (!cleanUnit) return s;
    if (s.endsWith(cleanUnit) || s.endsWith(` ${cleanUnit}`) || s.endsWith(`(${cleanUnit})`)) {
        return s;
    }
    return `${s} ${cleanUnit}`;
}

/**
 * Soru metninden ve başlığından kenar uzunluklarını ve iç şekil (minder, havuz vb.) bilgilerini ayıklar.
 * AI kenar değerlerini null döndürdüğünde veya eksik bıraktığında devreye girer.
 */
interface ExtractedDimensions {
    uzunKenar?: string;
    kisaKenar?: string;
    kareKenar?: string;
    yaricap?: string;
    birim?: string;
    icSekil?: {
        tip: 'kare' | 'dikdortgen';
        etiket: string;
        kenar?: string;
    };
}

function extractDimensionsFromText(text?: string, baslik?: string): ExtractedDimensions {
    const fullText = `${baslik || ''} ${text || ''}`.trim();
    if (!fullText) return {};

    const res: ExtractedDimensions = {};

    // 1. Birim çıkarımı
    const unitMatch = fullText.match(/\b(cm|metre|santimetre|m|birim|mm)\b/i);
    if (unitMatch) {
        const u = unitMatch[1].toLowerCase();
        res.birim = u === 'metre' ? 'm' : u === 'santimetre' ? 'cm' : u;
    }

    // 2. Uzun kenar çıkarımı (cebirsel veya sayısal): "uzun kenarı (4x + 8) metre" veya "uzun kenarı 12 cm"
    const uzunMatch = fullText.match(/uzun\s+kenar[ıi]?\s*(?:ise|olan)?\s*[:=]?\s*(\([^\)]+\)|[0-9a-zA-Z\s\+\-\*\/]+?)(?:\s*(?:metre|santimetre|birim|cm|m\b|\,))/i);
    if (uzunMatch && uzunMatch[1]) {
        res.uzunKenar = uzunMatch[1].trim();
    }

    // 3. Kısa kenar çıkarımı: "kısa kenarı ise (x + 2) metredir" veya "kısa kenarı 8 cm"
    const kisaMatch = fullText.match(/kısa\s+kenar[ıi]?\s*(?:ise|olan)?\s*[:=]?\s*(\([^\)]+\)|[0-9a-zA-Z\s\+\-\*\/]+?)(?:\s*(?:metre|santimetre|birim|cm|m\b|\,))/i);
    if (kisaMatch && kisaMatch[1]) {
        res.kisaKenar = kisaMatch[1].trim();
    }

    // 4. İki kenar birden: "kenarları 12 cm ve 8 cm olan"
    if (!res.uzunKenar && !res.kisaKenar) {
        const ikiKenarMatch = fullText.match(/kenarlar[ıi]?\s*(\([^\)]+\)|[0-9a-zA-Z\s\+\-]+?)\s*(?:cm|m)?\s*ve\s*(\([^\)]+\)|[0-9a-zA-Z\s\+\-]+?)\s*(?:cm|m|metre|santimetre|birim)/i);
        if (ikiKenarMatch) {
            res.uzunKenar = ikiKenarMatch[1].trim();
            res.kisaKenar = ikiKenarMatch[2].trim();
        }
    }

    // 5. Kare kenarı: "bir kenarı 6 cm olan kare" veya "kenar uzunluğu (2x + 1)"
    const kareMatch = fullText.match(/(?:bir\s+kenar[ıi]?|kenar\s+uzunluğu)\s*(?:ise|olan)?\s*[:=]?\s*(\([^\)]+\)|[0-9a-zA-Z\s\+\-\*\/]+?)(?:\s*(?:metre|santimetre|birim|cm|m\b|\,))/i);
    if (kareMatch && kareMatch[1]) {
        res.kareKenar = kareMatch[1].trim();
    }

    // 6. Yarıçap: "yarıçapı 5 cm olan"
    const rMatch = fullText.match(/yarıçap[ıi]?\s*(?:ise|olan)?\s*[:=]?\s*(\([^\)]+\)|[0-9a-zA-Z\s\+\-\*\/]+?)(?:\s*(?:metre|santimetre|birim|cm|m\b|\,))/i);
    if (rMatch && rMatch[1]) {
        res.yaricap = rMatch[1].trim();
    }

    // 7. İç şekil / plan tespiti (Minder, Havuz, Taralı Bölge vb.)
    const fullLower = fullText.toLowerCase();
    if (fullLower.includes('minder')) {
        res.icSekil = {
            tip: 'kare',
            etiket: 'Minder',
            kenar: res.kisaKenar ? `${res.kisaKenar}${res.birim ? ` ${res.birim}` : ''}` : undefined,
        };
    } else if (fullLower.includes('havuz')) {
        res.icSekil = {
            tip: fullLower.includes('kare') ? 'kare' : 'dikdortgen',
            etiket: 'Havuz',
        };
    } else if (fullLower.includes('taralı')) {
        res.icSekil = {
            tip: 'kare',
            etiket: 'Taralı Bölge',
        };
    }

    return res;
}

/** Sayısal veya string değeri güvenli sayıya çevirir */
function toNum(v: unknown, fallback = 0): number {
    if (typeof v === 'number') return isNaN(v) ? fallback : v;
    if (typeof v === 'string') {
        const n = parseFloat(v);
        return isNaN(n) ? fallback : n;
    }
    return fallback;
}

/** Etiket sonundaki "Noktası"/"Köşesi" vb. son eklerini kaldırır */
function stripVertexSuffix(s: string): string {
    return s.replace(/\s*(Noktası|Köşesi|noktası|köşesi)/g, '').trim();
}

// ── Ortak sabitler ───────────────────────────────────────────────────────────

const FONT = 'Lexend, system-ui, sans-serif';

const COLORS = [
    '#4f46e5', // indigo-600
    '#0ea5e9', // sky-500
    '#10b981', // emerald-500
    '#f59e0b', // amber-500
    '#ec4899', // pink-500
    '#8b5cf6', // violet-500
    '#ef4444', // red-500
    '#14b8a6', // teal-500
];

// Şekil dolgu opaklıkları için sabitler (hex renk kodu sonekinde kullanılır)
// 16 hex ≈ %9 opaklık (çok hafif dolgu), 18 hex ≈ %10 opaklık
const FILL_OPACITY_LIGHT = '16';   // ~9% — neredeyse şeffaf dolgu
const FILL_OPACITY_MED = '20';     // ~12%

// ── Shared SVG primitives ────────────────────────────────────────────────────

const SvgDefs: React.FC<{ id: string; color: string }> = ({ id, color }) => (
    <defs>
        <filter id={`shadow-${id}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="12" floodColor={color} floodOpacity="0.15" />
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.06" />
        </filter>
        <linearGradient id={`gradV-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.95" />
            <stop offset="100%" stopColor={color} stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id={`shapeFill-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.12" />
            <stop offset="100%" stopColor={color} stopOpacity="0.03" />
        </linearGradient>
        <marker id={`arrow-${id}`} markerWidth="10" markerHeight="10" refX="7" refY="4" orient="auto-start-reverse">
            <path d="M0,1 L0,7 L8,4 Z" fill={color} />
        </marker>
        <marker id={`arrowL-${id}`} markerWidth="10" markerHeight="10" refX="2" refY="4" orient="auto-start-reverse">
            <path d="M0,1 L0,7 L8,4 Z" fill={color} />
        </marker>
    </defs>
);

const GridLines: React.FC<{ x1: number; x2: number; yValues: number[] }> = ({ x1, x2, yValues }) => (
    <>
        {yValues.map((y, i) => (
            <line key={i} x1={x1} y1={y} x2={x2} y2={y}
                stroke="#e2e8f0" strokeWidth="1" strokeDasharray="4 3" />
        ))}
    </>
);

// ── Ana bileşen ──────────────────────────────────────────────────────────────

export interface GraphicRendererProps {
    grafik?: GrafikVerisi;
    soruMetni?: string;
    className?: string;
}

export const GraphicRenderer: React.FC<GraphicRendererProps> = ({
    grafik,
    soruMetni,
    className = '',
}) => {
    if (!grafik) return null;

    const { tip: rawTip, baslik, veri, ozellikler, not } = grafik;
    const tip = normalizeTip(rawTip);
    const anaRenk = ozellikler?.renk || COLORS[0];
    const uid = tip.replace(/_/g, '-');

    const renderContent = (): React.ReactNode => {

        /* ── SIKLIK TABLOSU ─────────────────────────────────────────────── */
        if (tip === 'siklik_tablosu') {
            const toplam = veri.reduce((s, v) => s + toNum(v.deger), 0) || 1;
            return (
                <div className="w-full overflow-hidden rounded-xl border border-indigo-100 shadow-sm mt-3">
                    <table className="w-full text-sm">
                        <thead>
                            <tr style={{ background: `linear-gradient(90deg,${anaRenk}22,${anaRenk}0a)` }}>
                                <th className="px-4 py-2.5 text-left font-bold text-gray-700" style={{ fontFamily: FONT }}>Kategori</th>
                                <th className="px-4 py-2.5 text-right font-bold text-gray-700" style={{ fontFamily: FONT }}>Sıklık</th>
                                <th className="px-4 py-2.5 text-right font-bold text-gray-700" style={{ fontFamily: FONT }}>%</th>
                            </tr>
                        </thead>
                        <tbody>
                            {veri.map((item, idx) => (
                                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                    <td className="px-4 py-2 font-medium text-gray-800" style={{ fontFamily: FONT }}>
                                        <span className="inline-block w-3 h-3 rounded-full mr-2 align-middle"
                                            style={{ background: COLORS[idx % COLORS.length] }} />
                                        {item.etiket}{item.nesne ? ` (${item.nesne})` : ''}
                                    </td>
                                    <td className="px-4 py-2 text-right font-bold" style={{ color: COLORS[idx % COLORS.length], fontFamily: FONT }}>
                                        {item.deger}{item.birim ? ` ${item.birim}` : ''}
                                    </td>
                                    <td className="px-4 py-2 text-right text-xs text-gray-500" style={{ fontFamily: FONT }}>
                                        {Math.round((toNum(item.deger) / toplam) * 100)}%
                                    </td>
                                </tr>
                            ))}
                            <tr className="border-t-2 border-gray-200">
                                <td className="px-4 py-2 font-extrabold text-gray-700" style={{ fontFamily: FONT }}>Toplam</td>
                                <td className="px-4 py-2 text-right font-extrabold" style={{ color: anaRenk, fontFamily: FONT }}>{toplam}</td>
                                <td className="px-4 py-2 text-right font-bold text-gray-500" style={{ fontFamily: FONT }}>100%</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            );
        }

        /* ── ÇETELE TABLOSU ─────────────────────────────────────────────── */
        if (tip === 'cetele_tablosu') {
            const renderTally = (n: number) => {
                const groups = Math.floor(n / 5);
                const rem = n % 5;
                return (
                    <span className="inline-flex items-center gap-1 flex-wrap">
                        {Array.from({ length: groups }).map((_, gi) => (
                            <span key={gi} className="inline-flex items-center" style={{ color: '#059669', fontFamily: 'monospace', fontSize: '15px', fontWeight: 700, letterSpacing: '-2px' }}>
                                <span>||||</span>
                                <span style={{ display: 'inline-block', width: '10px', height: '2px', background: '#059669', transform: 'rotate(-70deg)', transformOrigin: 'center', marginLeft: '-2px', marginRight: '4px' }} />
                            </span>
                        ))}
                        {rem > 0 && (
                            <span style={{ color: '#059669', fontFamily: 'monospace', fontSize: '15px', fontWeight: 700, letterSpacing: '-2px' }}>
                                {'|'.repeat(rem)}
                            </span>
                        )}
                        {n === 0 && <span className="text-gray-300 text-sm">—</span>}
                    </span>
                );
            };
            return (
                <div className="w-full overflow-hidden rounded-xl border border-emerald-100 shadow-sm mt-3">
                    <table className="w-full text-sm">
                        <thead>
                            <tr style={{ background: 'linear-gradient(90deg,#d1fae522,#d1fae508)' }}>
                                <th className="px-4 py-2.5 text-left font-bold text-emerald-800" style={{ fontFamily: FONT }}>Kategori</th>
                                <th className="px-4 py-2.5 text-left font-bold text-emerald-800" style={{ fontFamily: FONT }}>Çetele</th>
                                <th className="px-4 py-2.5 text-right font-bold text-emerald-800" style={{ fontFamily: FONT }}>Sayı</th>
                            </tr>
                        </thead>
                        <tbody>
                            {veri.map((item, idx) => (
                                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-emerald-50/30'}>
                                    <td className="px-4 py-2.5 font-semibold text-gray-700" style={{ fontFamily: FONT }}>{item.etiket}</td>
                                    <td className="px-4 py-3">{renderTally(toNum(item.deger))}</td>
                                    <td className="px-4 py-2.5 text-right font-extrabold" style={{ color: '#059669', fontFamily: FONT }}>{item.deger}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        }

        /* ── SÜTUN GRAFİĞİ ──────────────────────────────────────────────── */
        if (tip === 'sutun_grafigi') {
            const maxVal = Math.max(...veri.map(v => toNum(v.deger)), 1);
            const W = 460, H = 240, PL = 50, PR = 12, PT = 22, PB = 56;
            const cW = W - PL - PR, cH = H - PT - PB;
            const barW = Math.min(52, (cW / veri.length) * 0.58);
            const ySteps = 5;
            return (
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-w-xl mx-auto mt-3"
                    style={{ fontFamily: FONT }} preserveAspectRatio="xMidYMid meet">
                    <SvgDefs id={uid} color={anaRenk} />
                    <GridLines x1={PL} x2={W - PR}
                        yValues={Array.from({ length: ySteps + 1 }, (_, i) => H - PB - (cH / ySteps) * i)} />
                    <line x1={PL} y1={PT} x2={PL} y2={H - PB} stroke="#94a3b8" strokeWidth="2" />
                    <line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke="#94a3b8" strokeWidth="2" />
                    {Array.from({ length: ySteps + 1 }, (_, i) => (
                        <text key={i} x={PL - 7} y={H - PB - (cH / ySteps) * i + 4}
                            fontSize="10" fill="#64748b" textAnchor="end">
                            {Math.round((maxVal / ySteps) * i)}
                        </text>
                    ))}
                    {veri.map((item, idx) => {
                        const val = toNum(item.deger);
                        const bH = (val / maxVal) * cH;
                        const slotW = cW / veri.length;
                        const bx = PL + slotW * idx + (slotW - barW) / 2;
                        const by = H - PB - bH;
                        const col = COLORS[idx % COLORS.length];
                        return (
                            <g key={idx}>
                                <rect x={bx} y={by} width={barW} height={bH}
                                    fill={col} rx="3" opacity="0.87"
                                    filter={`url(#shadow-${uid})`} />
                                {/* Gradient overlay */}
                                <rect x={bx} y={by} width={barW} height={Math.min(bH * 0.35, 18)}
                                    fill="white" rx="3" opacity="0.15" />
                                <text x={bx + barW / 2} y={H - PB + 15} fontSize="11" fill="#475569" textAnchor="middle">{item.etiket}</text>
                                {item.birim && (
                                    <text x={bx + barW / 2} y={H - PB + 27} fontSize="9" fill="#94a3b8" textAnchor="middle">{item.birim}</text>
                                )}
                                <text x={bx + barW / 2} y={by - 6} fontSize="11" fill={col} fontWeight="700" textAnchor="middle">{val}</text>
                            </g>
                        );
                    })}
                </svg>
            );
        }

        /* ── PASTA GRAFİĞİ ──────────────────────────────────────────────── */
        if (tip === 'pasta_grafigi') {
            const total = veri.reduce((s, v) => s + toNum(v.deger), 0) || 1;
            const cx = 100, cy = 100, R = 82, Ri = 30;
            let startAngle = -90;
            return (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mt-3">
                    <svg viewBox="0 0 200 200" className="w-44 h-44 flex-shrink-0"
                        style={{ fontFamily: FONT, filter: 'drop-shadow(0 4px 10px #0002)' }}>
                        <SvgDefs id={uid} color={anaRenk} />
                        {veri.map((item, idx) => {
                            const val = toNum(item.deger);
                            const angle = (val / total) * 360;
                            const endAngle = startAngle + angle;
                            const midAngle = startAngle + angle / 2;
                            const rad = Math.PI / 180;
                            const x1 = cx + R * Math.cos(startAngle * rad);
                            const y1 = cy + R * Math.sin(startAngle * rad);
                            const x2 = cx + R * Math.cos(endAngle * rad);
                            const y2 = cy + R * Math.sin(endAngle * rad);
                            const ix1 = cx + Ri * Math.cos(endAngle * rad);
                            const iy1 = cy + Ri * Math.sin(endAngle * rad);
                            const ix2 = cx + Ri * Math.cos(startAngle * rad);
                            const iy2 = cy + Ri * Math.sin(startAngle * rad);
                            const large = angle > 180 ? 1 : 0;
                            const path = `M${x1},${y1} A${R},${R} 0 ${large} 1 ${x2},${y2} L${ix1},${iy1} A${Ri},${Ri} 0 ${large} 0 ${ix2},${iy2} Z`;
                            const pct = Math.round((val / total) * 100);
                            const midR = (R + Ri) / 2;
                            const lx = cx + midR * Math.cos(midAngle * rad);
                            const ly = cy + midR * Math.sin(midAngle * rad);
                            const col = COLORS[idx % COLORS.length];
                            startAngle = endAngle;
                            return (
                                <g key={idx}>
                                    <path d={path} fill={col} stroke="#fff" strokeWidth="2" opacity="0.9" />
                                    {pct >= 8 && (
                                        <text x={lx} y={ly + 4} fontSize="9" fill="#fff" fontWeight="700" textAnchor="middle">{pct}%</text>
                                    )}
                                </g>
                            );
                        })}
                        <text x={cx} y={cy - 5} fontSize="9" fill="#64748b" textAnchor="middle">Toplam</text>
                        <text x={cx} y={cy + 9} fontSize="13" fill="#1e293b" fontWeight="700" textAnchor="middle">{total}</text>
                    </svg>
                    <div className="flex flex-col gap-1.5 text-xs">
                        {veri.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: COLORS[idx % COLORS.length] }} />
                                <span style={{ fontFamily: FONT, color: '#374151' }}>
                                    {item.etiket}: <strong>{item.deger}</strong>{item.birim ? ` ${item.birim}` : ''}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            );
        }

        /* ── ÇİZGİ GRAFİĞİ ──────────────────────────────────────────────── */
        if (tip === 'cizgi_grafigi') {
            const maxVal = Math.max(...veri.map(v => toNum(v.deger)), 1);
            const W = 460, H = 240, PL = 50, PR = 16, PT = 22, PB = 56;
            const cW = W - PL - PR, cH = H - PT - PB;
            const stepX = veri.length > 1 ? cW / (veri.length - 1) : cW;
            const pts = veri.map((v, i) => ({
                x: PL + stepX * i,
                y: H - PB - (toNum(v.deger) / maxVal) * cH,
            }));
            const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
            const areaPath = pts.length > 1
                ? `${linePath} L${pts[pts.length - 1].x},${H - PB} L${pts[0].x},${H - PB} Z`
                : '';
            return (
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-w-xl mx-auto mt-3"
                    style={{ fontFamily: FONT }} preserveAspectRatio="xMidYMid meet">
                    <SvgDefs id={uid} color={anaRenk} />
                    <defs>
                        <linearGradient id={`area-${uid}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={anaRenk} stopOpacity="0.22" />
                            <stop offset="100%" stopColor={anaRenk} stopOpacity="0.02" />
                        </linearGradient>
                    </defs>
                    <GridLines x1={PL} x2={W - PR}
                        yValues={Array.from({ length: 6 }, (_, i) => H - PB - (cH / 5) * i)} />
                    <line x1={PL} y1={PT} x2={PL} y2={H - PB} stroke="#94a3b8" strokeWidth="2" />
                    <line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke="#94a3b8" strokeWidth="2" />
                    {Array.from({ length: 6 }, (_, i) => (
                        <text key={i} x={PL - 7} y={H - PB - (cH / 5) * i + 4} fontSize="10" fill="#64748b" textAnchor="end">
                            {Math.round(maxVal / 5 * i)}
                        </text>
                    ))}
                    {areaPath && <path d={areaPath} fill={`url(#area-${uid})`} />}
                    <path d={linePath} fill="none" stroke={anaRenk} strokeWidth="2.5"
                        strokeLinejoin="round" strokeLinecap="round" />
                    {pts.map((p, idx) => (
                        <g key={idx}>
                            <circle cx={p.x} cy={p.y} r="5.5" fill="white" stroke={anaRenk} strokeWidth="2.5" />
                            <circle cx={p.x} cy={p.y} r="2.5" fill={anaRenk} />
                            <text x={p.x} y={H - PB + 15} fontSize="11" fill="#475569" textAnchor="middle">{veri[idx].etiket}</text>
                            {veri[idx].birim && (
                                <text x={p.x} y={H - PB + 27} fontSize="9" fill="#94a3b8" textAnchor="middle">{veri[idx].birim}</text>
                            )}
                            <text x={p.x} y={p.y - 9} fontSize="10" fill={anaRenk} fontWeight="700" textAnchor="middle">{veri[idx].deger}</text>
                        </g>
                    ))}
                </svg>
            );
        }

        /* ── ÜÇGEN ──────────────────────────────────────────────────────── */
        if (tip === 'ucgen') {
            const geo = parseGeometryVeri(veri);
            const pts_raw = ozellikler?.etiketler?.length
                ? ozellikler.etiketler
                : geo.vertexLabels.length >= 3
                    ? geo.vertexLabels
                    : ['A', 'B', 'C'];
            const sides = (ozellikler?.kenarlar?.length ? ozellikler.kenarlar : geo.edgeLengths)
                ?.filter(k => k !== null && k !== undefined && String(k).trim() !== '' && String(k).toLowerCase() !== 'null');
            const edgeUnit = geo.unit || ozellikler?.birim || '';
            return (
                <svg viewBox="0 0 240 180" className="w-full max-w-xs mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 3px 6px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <polygon points="120,16 24,160 216,160"
                        fill={`url(#shapeFill-${uid})`} stroke={anaRenk} strokeWidth="2.5" strokeLinejoin="round" />
                    {[{ x: 120, y: 16 }, { x: 24, y: 160 }, { x: 216, y: 160 }].map((v, i) => (
                        <g key={i}>
                            <circle cx={v.x} cy={v.y} r="4" fill={anaRenk} />
                            <text x={v.x + (i === 0 ? 0 : i === 1 ? -13 : 13)} y={v.y + (i === 0 ? -9 : 17)}
                                fontSize="13" fill="#1e293b" fontWeight="700" textAnchor="middle">
                                {pts_raw[i] ?? String.fromCharCode(65 + i)}
                            </text>
                        </g>
                    ))}
                    {sides && sides.length >= 1 && (
                        <text x="64" y="96" fontSize="12" fill={anaRenk} fontWeight="700" textAnchor="middle"
                            transform="rotate(-56,64,96)">{formatWithUnit(sides[0], edgeUnit)}</text>
                    )}
                    {sides && sides.length >= 2 && (
                        <text x="176" y="96" fontSize="12" fill={anaRenk} fontWeight="700" textAnchor="middle"
                            transform="rotate(56,176,96)">{formatWithUnit(sides[1], edgeUnit)}</text>
                    )}
                    {sides && sides.length >= 3 && (
                        <text x="120" y="175" fontSize="12" fill={anaRenk} fontWeight="700" textAnchor="middle">
                            {formatWithUnit(sides[2], edgeUnit)}
                        </text>
                    )}
                    {geo.angles.length > 0 && geo.angles[0] !== 90 && (
                        <text x="44" y="148" fontSize="11" fill="#64748b" textAnchor="middle">
                            {geo.angles[0]}°
                        </text>
                    )}
                </svg>
            );
        }

        /* ── DİK ÜÇGEN ──────────────────────────────────────────────────── */
        if (tip === 'dik_ucgen') {
            const geo = parseGeometryVeri(veri);
            const sides = ozellikler?.kenarlar?.length
                ? ozellikler.kenarlar
                : geo.edgeLengths.length > 0
                    ? geo.edgeLengths
                    : undefined;
            const pts_raw = ozellikler?.etiketler?.length
                ? ozellikler.etiketler
                : geo.vertexLabels.length >= 3
                    ? geo.vertexLabels
                    : ['A', 'B', 'C'];
            const edgeUnit = geo.unit || ozellikler?.birim || '';
            return (
                <svg viewBox="0 0 240 180" className="w-full max-w-xs mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 3px 6px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <polygon points="24,160 24,30 216,160"
                        fill={`url(#shapeFill-${uid})`} stroke={anaRenk} strokeWidth="2.5" strokeLinejoin="round" />
                    <polyline points="24,148 36,148 36,160" fill="none" stroke={anaRenk} strokeWidth="2" />
                    {[{ x: 24, y: 160 }, { x: 24, y: 30 }, { x: 216, y: 160 }].map((v, i) => (
                        <g key={i}>
                            <circle cx={v.x} cy={v.y} r="4" fill={anaRenk} />
                            <text x={v.x + (i === 0 ? -13 : i === 1 ? -13 : 13)} y={v.y + (i === 2 ? 17 : i === 1 ? -9 : 17)}
                                fontSize="13" fill="#1e293b" fontWeight="700" textAnchor="middle">
                                {pts_raw[i] ?? String.fromCharCode(65 + i)}
                            </text>
                        </g>
                    ))}
                    {sides && sides.length >= 1 && (
                        <text x="9" y="100" fontSize="12" fill={anaRenk} fontWeight="700" textAnchor="middle">
                            {formatWithUnit(sides[0], edgeUnit)}
                        </text>
                    )}
                    {sides && sides.length >= 2 && (
                        <text x="120" y="176" fontSize="12" fill={anaRenk} fontWeight="700" textAnchor="middle">
                            {formatWithUnit(sides[1], edgeUnit)}
                        </text>
                    )}
                    {sides && sides.length >= 3 && (
                        <text x="132" y="89" fontSize="12" fill={anaRenk} fontWeight="700" textAnchor="middle"
                            transform="rotate(35,132,89)">{formatWithUnit(sides[2], edgeUnit)}</text>
                    )}
                </svg>
            );
        }

        /* ── KARE / DİKDÖRTGEN ──────────────────────────────────────────── */
        if (tip === 'kare' || tip === 'dikdortgen') {
            const geo = parseGeometryVeri(veri);
            const extracted = extractDimensionsFromText(soruMetni, baslik);

            // Kenarları topla ve null, undefined, "null" olanları ayıkla
            const rawSides = ozellikler?.kenarlar?.length
                ? ozellikler.kenarlar
                : geo.edgeLengths.length > 0
                    ? geo.edgeLengths
                    : [];
            const sanitizedSides = rawSides.filter(
                (k) => k !== null && k !== undefined && String(k).trim() !== '' && String(k).toLowerCase() !== 'null' && String(k).toLowerCase() !== 'undefined'
            );

            // Eğer kenarlar boşsa, soru metninden çıkarılanları kullan
            let sides: (number | string)[] = sanitizedSides;
            if (sides.length === 0) {
                if (tip === 'dikdortgen') {
                    if (extracted.uzunKenar && extracted.kisaKenar) {
                        sides = [extracted.uzunKenar, extracted.kisaKenar];
                    } else if (extracted.uzunKenar) {
                        sides = [extracted.uzunKenar];
                    }
                } else if (tip === 'kare') {
                    if (extracted.kareKenar) {
                        sides = [extracted.kareKenar];
                    } else if (extracted.kisaKenar) {
                        sides = [extracted.kisaKenar];
                    }
                }
            } else if (sides.length === 1 && tip === 'dikdortgen' && extracted.kisaKenar) {
                sides.push(extracted.kisaKenar);
            }

            const edgeUnit = geo.unit || ozellikler?.birim || extracted.birim || '';

            // İç şekil (Minder, Havuz, Taralı Alan vb.)
            const icSekil = ozellikler?.icSekil || extracted.icSekil;

            // Genişletilmiş ViewBox (0 0 290 180): Sağ kenar etiketleri (örn: (x + 2) m) asla kırpılmaz
            const rW = tip === 'kare' ? 120 : 160;
            const rH = tip === 'kare' ? 120 : 86;
            const ox = tip === 'kare' ? 70 : 48;
            const oy = tip === 'kare' ? 30 : 47;

            // İç şekil boyutları
            const icW = icSekil ? (icSekil.tip === 'kare' ? Math.round(rH * 0.72) : Math.round(rW * 0.55)) : 0;
            const icH = icSekil ? (icSekil.tip === 'kare' ? Math.round(rH * 0.72) : Math.round(rH * 0.6)) : 0;
            const icOx = ox + Math.round((rW - icW) / 2);
            const icOy = oy + Math.round((rH - icH) / 2);

            const topLabel = sides && sides.length >= 1 ? formatWithUnit(sides[0], edgeUnit) : '';
            const rightLabel = tip === 'dikdortgen' && sides && sides.length >= 2
                ? formatWithUnit(sides[1], edgeUnit)
                : tip === 'kare' && sides && sides.length >= 1
                    ? formatWithUnit(sides[0], edgeUnit)
                    : '';

            return (
                <svg viewBox="0 0 290 180" className="w-full max-w-xs mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 3px 6px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    {/* Dış Alan (Saha / Dikdörtgen) */}
                    <rect x={ox} y={oy} width={rW} height={rH}
                        fill={`url(#shapeFill-${uid})`} stroke={anaRenk} strokeWidth="2.5" rx="4" />

                    {/* Dik açı işaretleri */}
                    <polyline points={`${ox + 10},${oy} ${ox + 10},${oy + 10} ${ox},${oy + 10}`}
                        fill="none" stroke={anaRenk} strokeWidth="1.5" opacity="0.45" />
                    <polyline points={`${ox + rW - 10},${oy} ${ox + rW - 10},${oy + 10} ${ox + rW},${oy + 10}`}
                        fill="none" stroke={anaRenk} strokeWidth="1.5" opacity="0.45" />

                    {/* İç Şekil Planı (Minder / Havuz vb.) */}
                    {icSekil && (
                        <g>
                            <rect
                                x={icOx}
                                y={icOy}
                                width={icW}
                                height={icH}
                                fill={anaRenk}
                                fillOpacity="0.16"
                                stroke={anaRenk}
                                strokeWidth="2"
                                strokeDasharray="4 3"
                                rx="3"
                            />
                            <text
                                x={ox + rW / 2}
                                y={oy + rH / 2 + 4}
                                fontSize="11"
                                fill={anaRenk}
                                fontWeight="800"
                                textAnchor="middle"
                            >
                                {icSekil.etiket}
                            </text>
                            {(() => {
                                const icKenarVal = 'kenar' in icSekil ? icSekil.kenar : ('kenarlar' in icSekil ? icSekil.kenarlar?.[0] : undefined);
                                const icKenarText = formatWithUnit(icKenarVal, edgeUnit);
                                return icKenarText ? (
                                    <text
                                        x={ox + rW / 2}
                                        y={icOy + icH - 6}
                                        fontSize="9.5"
                                        fill="#475569"
                                        fontWeight="700"
                                        textAnchor="middle"
                                    >
                                        {icKenarText}
                                    </text>
                                ) : null;
                            })()}
                        </g>
                    )}

                    {/* Üst Kenar Etiketi (örn: (4x + 8) m) */}
                    {topLabel && (
                        <text
                            x={ox + rW / 2}
                            y={oy - 8}
                            fontSize={topLabel.length > 8 ? "11.5" : "13"}
                            fill={anaRenk}
                            fontWeight="700"
                            textAnchor="middle"
                        >
                            {topLabel}
                        </text>
                    )}

                    {/* Sağ Kenar Etiketi (örn: (x + 2) m) — 68px genişlik alanı ile kırpılma sıfırlandı */}
                    {rightLabel && (
                        <text
                            x={ox + rW + 10}
                            y={oy + rH / 2 + 5}
                            fontSize={rightLabel.length > 8 ? "11.5" : "13"}
                            fill={anaRenk}
                            fontWeight="700"
                            textAnchor="start"
                        >
                            {rightLabel}
                        </text>
                    )}

                    {/* Kare eşitlik çentikleri (sadece iç şekil yoksa) */}
                    {tip === 'kare' && !icSekil && (
                        <>
                            {[[ox + rW / 2 - 5, oy + 7, ox + rW / 2 + 5, oy + 7],
                              [ox + rW / 2 - 5, oy + rH - 7, ox + rW / 2 + 5, oy + rH - 7],
                              [ox + 7, oy + rH / 2 - 5, ox + 7, oy + rH / 2 + 5],
                              [ox + rW - 7, oy + rH / 2 - 5, ox + rW - 7, oy + rH / 2 + 5],
                            ].map(([x1, y1, x2, y2], i) => (
                                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={anaRenk} strokeWidth="2" />
                            ))}
                        </>
                    )}
                </svg>
            );
        }

        /* ── PARALEL KENAR ──────────────────────────────────────────────── */
        if (tip === 'paralel_kenar') {
            const geo = parseGeometryVeri(veri);
            const sides = (ozellikler?.kenarlar ?? geo.edgeLengths)?.filter((k: number | string) => k !== null && k !== undefined && String(k).trim() !== '' && String(k).toLowerCase() !== 'null');
            const skew = 34;
            return (
                <svg viewBox="0 0 280 165" className="w-full max-w-sm mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 3px 6px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <polygon points={`${skew},28 ${246},28 ${246 - skew},136 ${10},136`}
                        fill={`url(#shapeFill-${uid})`} stroke={anaRenk} strokeWidth="2.5" />
                    {/* Parallel arrows on top/bottom */}
                    {[{ x1: 108, y1: 23, x2: 138, y2: 23 }, { x1: 100, y1: 141, x2: 130, y2: 141 }].map((l, i) => (
                        <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
                            stroke={anaRenk} strokeWidth="2" markerEnd={`url(#arrow-${uid})`} />
                    ))}
                    {/* Parallel arrows on left/right */}
                    {[{ x1: 26, y1: 100, x2: 22, y2: 76 }, { x1: 238, y1: 100, x2: 234, y2: 76 }].map((l, i) => (
                        <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
                            stroke={anaRenk} strokeWidth="2" markerEnd={`url(#arrow-${uid})`} />
                    ))}
                    {/* Dimension labels */}
                    {sides && sides.length >= 1 && (
                        <text x="140" y="18" fontSize="13" fill={anaRenk} fontWeight="700" textAnchor="middle">{sides[0]}</text>
                    )}
                    {sides && sides.length >= 2 && (
                        <text x="13" y="84" fontSize="13" fill={anaRenk} fontWeight="700" textAnchor="middle" transform="rotate(-58,13,84)">{sides[1]}</text>
                    )}
                    {ozellikler?.acilar && ozellikler.acilar.length >= 1 && (
                        <text x="52" y="136" fontSize="12" fill="#64748b" textAnchor="middle">{ozellikler.acilar[0]}°</text>
                    )}
                </svg>
            );
        }

        /* ── ÇOKGEN ─────────────────────────────────────────────────────── */
        if (tip === 'cokgen') {
            // kenarSayisi tercih edilir; yoksa veri array uzunluğu fallback olarak kullanılır
            // (AI her köşeye bir veri öğesi döndürebilir; örn. 5 veri → beşgen)
            const n = Math.max(3, Math.min(12, ozellikler?.kenarSayisi ?? veri.length ?? 6));
            const cx = 120, cy = 90, R = 72;
            const polyPts = Array.from({ length: n }, (_, i) => {
                const angle = ((2 * Math.PI * i) / n) - Math.PI / 2;
                return { x: cx + R * Math.cos(angle), y: cy + R * Math.sin(angle) };
            });
            const polyStr = polyPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
            const vertexLabels = ozellikler?.etiketler ?? polyPts.map((_, i) => String.fromCharCode(65 + i));
            const side = ozellikler?.kenarlar?.[0];
            return (
                <svg viewBox="0 0 240 180" className="w-full max-w-xs mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 3px 6px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <polygon points={polyStr} fill={`url(#shapeFill-${uid})`} stroke={anaRenk} strokeWidth="2.5" />
                    {polyPts.map((p, i) => {
                        const labelR = R + 15;
                        const angle = ((2 * Math.PI * i) / n) - Math.PI / 2;
                        const lx = cx + labelR * Math.cos(angle);
                        const ly = cy + labelR * Math.sin(angle);
                        return (
                            <g key={i}>
                                <circle cx={p.x} cy={p.y} r="3.5" fill={anaRenk} />
                                {n <= 9 && (
                                    <text x={lx} y={ly + 4} fontSize="11" fill="#1e293b" fontWeight="700" textAnchor="middle">
                                        {vertexLabels[i] ?? ''}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                    {side && (
                        <text x={cx} y={cy + 5} fontSize="12" fill={anaRenk} fontWeight="700" textAnchor="middle">a = {side}</text>
                    )}
                    <text x={cx} y="172" fontSize="11" fill="#64748b" textAnchor="middle">{n}-gen</text>
                </svg>
            );
        }

        /* ── DAİRE ──────────────────────────────────────────────────────── */
        if (tip === 'daire') {
            const r = 72;
            const geo = parseGeometryVeri(veri);
            const rawYaricap = ozellikler?.yaricap ?? geo.radius ?? geo.edgeLengths[0];
            const yaricap = rawYaricap !== null && rawYaricap !== undefined && String(rawYaricap).toLowerCase() !== 'null' ? rawYaricap : undefined;
            const cap = ozellikler?.kenarlar?.[0];
            return (
                <svg viewBox="0 0 240 200" className="w-full max-w-xs mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 4px 10px #0002)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <defs>
                        <radialGradient id={`radGrad-${uid}`} cx="38%" cy="33%" r="58%">
                            <stop offset="0%" stopColor={anaRenk} stopOpacity="0.22" />
                            <stop offset="100%" stopColor={anaRenk} stopOpacity="0.06" />
                        </radialGradient>
                    </defs>
                    <circle cx="120" cy="100" r={r} fill={`url(#radGrad-${uid})`} stroke={anaRenk} strokeWidth="2.5" />
                    <circle cx="120" cy="100" r="3.5" fill={anaRenk} />
                    <line x1="120" y1="100" x2={120 + r} y2="100"
                        stroke={anaRenk} strokeWidth="2" strokeDasharray="5 3" />
                    {yaricap && (
                        <text x={120 + r / 2} y="90" fontSize="13" fill={anaRenk} fontWeight="700" textAnchor="middle">r = {yaricap}</text>
                    )}
                    {cap && (
                        <>
                            <line x1={120 - r} y1="100" x2={120 + r} y2="100"
                                stroke={anaRenk} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
                            <text x="120" y="116" fontSize="11" fill={anaRenk} textAnchor="middle">d = {cap}</text>
                        </>
                    )}
                    <text x="127" y="115" fontSize="12" fill={anaRenk} fontWeight="700">O</text>
                </svg>
            );
        }

        /* ── DOĞRU PARÇASI ──────────────────────────────────────────────── */
        if (tip === 'dogru_parcasi') {
            const geo = parseGeometryVeri(veri);
            const uzunluk = ozellikler?.kenarlar?.[0] ?? geo.edgeLengths[0];
            const birim = (geo.unit || ozellikler?.birim) ?? '';
            const stripSuffix = stripVertexSuffix;
            const A = veri[0]?.etiket
                ? stripSuffix(veri[0].etiket) || geo.vertexLabels[0] || 'A'
                : geo.vertexLabels[0] || 'A';
            const B = veri[1]?.etiket
                ? stripSuffix(veri[1].etiket) || geo.vertexLabels[1] || 'B'
                : geo.vertexLabels[1] || 'B';
            return (
                <svg viewBox="0 0 340 96" className="w-full max-w-sm mx-auto mt-2" style={{ fontFamily: FONT }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <line x1="28" y1="46" x2="312" y2="46"
                        stroke={anaRenk} strokeWidth="3" strokeLinecap="round"
                        markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    <circle cx="52" cy="46" r="5.5" fill={anaRenk} stroke="white" strokeWidth="1.5" />
                    <circle cx="288" cy="46" r="5.5" fill={anaRenk} stroke="white" strokeWidth="1.5" />
                    <text x="52" y="30" fontSize="14" fill="#1e293b" fontWeight="700" textAnchor="middle">{A}</text>
                    <text x="288" y="30" fontSize="14" fill="#1e293b" fontWeight="700" textAnchor="middle">{B}</text>
                    {uzunluk && (
                        <>
                            <line x1="52" y1="68" x2="288" y2="68" stroke="#94a3b8" strokeWidth="1" />
                            <line x1="52" y1="62" x2="52" y2="74" stroke="#94a3b8" strokeWidth="1" />
                            <line x1="288" y1="62" x2="288" y2="74" stroke="#94a3b8" strokeWidth="1" />
                            <text x="170" y="86" fontSize="13" fill={anaRenk} fontWeight="700" textAnchor="middle">{uzunluk} {birim}</text>
                        </>
                    )}
                </svg>
            );
        }

        /* ── AÇI ────────────────────────────────────────────────────────── */
        if (tip === 'aci') {
            const geo = parseGeometryVeri(veri);
            const deg = toNum(ozellikler?.acilar?.[0] ?? geo.angles[0], 60);
            const rad = (deg * Math.PI) / 180;
            const cx = 64, cy = 136, len = 116, arcR = 38;
            const x1 = cx + len, y1 = cy;
            const x2 = cx + len * Math.cos(-rad), y2 = cy + len * Math.sin(-rad);
            const ax1 = cx + arcR, ay1 = cy;
            const ax2 = cx + arcR * Math.cos(-rad), ay2 = cy + arcR * Math.sin(-rad);
            const large = deg > 180 ? 1 : 0;
            const midA = -rad / 2;
            const lx = cx + (arcR + 16) * Math.cos(midA);
            const ly = cy + (arcR + 16) * Math.sin(midA);
            const vs = geo.vertexLabels.length >= 3
                ? geo.vertexLabels.slice(0, 3).map(l => ({ etiket: l }))
                : veri.slice(0, 3);
            return (
                <svg viewBox="0 0 300 170" className="w-full max-w-sm mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 2px 4px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <path d={`M${cx},${cy} L${ax1},${ay1} A${arcR},${arcR} 0 ${large} 0 ${ax2},${ay2} Z`}
                        fill={`${anaRenk}${FILL_OPACITY_LIGHT}`} />
                    <line x1={cx} y1={cy} x2={x1} y2={y1} stroke={anaRenk} strokeWidth="2.5" strokeLinecap="round" />
                    <line x1={cx} y1={cy} x2={x2} y2={y2} stroke={anaRenk} strokeWidth="2.5" strokeLinecap="round" />
                    <path d={`M${ax1},${ay1} A${arcR},${arcR} 0 ${large} 0 ${ax2},${ay2}`}
                        fill="none" stroke={anaRenk} strokeWidth="2" />
                    <text x={lx} y={ly} fontSize="13" fill={anaRenk} fontWeight="700" textAnchor="middle">{deg}°</text>
                    <text x={cx - 13} y={cy + 8} fontSize="13" fill="#1e293b" fontWeight="700">{vs[0]?.etiket ?? 'O'}</text>
                    <text x={x1 + 9} y={y1 + 5} fontSize="13" fill="#1e293b">{vs[1]?.etiket ?? 'A'}</text>
                    <text x={x2 + 7} y={y2 - 5} fontSize="13" fill="#1e293b">{vs[2]?.etiket ?? 'B'}</text>
                    {deg === 90 && (
                        <polyline points={`${cx + 14},${cy} ${cx + 14},${cy - 14} ${cx},${cy - 14}`}
                            fill="none" stroke={anaRenk} strokeWidth="1.5" />
                    )}
                </svg>
            );
        }

        /* ── KESİR MODELİ ───────────────────────────────────────────────── */
        if (tip === 'kesir_modeli') {
            const payda = Math.max(2, toNum(ozellikler?.kenarlar?.[0], veri.length));
            const pay = Math.max(0, toNum(ozellikler?.kenarlar?.[1], veri.filter(v => toNum(v.deger) === 1 || v.nesne === 'dolu').length));
            const sliceA = 360 / payda;
            const cx = 100, cy = 100, R = 86;
            return (
                <div className="flex flex-col items-center gap-3 mt-3">
                    <svg viewBox="0 0 200 200" className="w-40 h-40"
                        style={{ fontFamily: FONT, filter: 'drop-shadow(0 4px 10px #0002)' }}>
                        <SvgDefs id={uid} color={anaRenk} />
                        {Array.from({ length: payda }).map((_, i) => {
                            const sA = (i * sliceA - 90) * (Math.PI / 180);
                            const eA = ((i + 1) * sliceA - 90) * (Math.PI / 180);
                            const x1 = cx + R * Math.cos(sA), y1 = cy + R * Math.sin(sA);
                            const x2 = cx + R * Math.cos(eA), y2 = cy + R * Math.sin(eA);
                            const dolu = i < pay;
                            return (
                                <path key={i}
                                    d={`M${cx},${cy} L${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2} Z`}
                                    fill={dolu ? anaRenk : `${anaRenk}${FILL_OPACITY_LIGHT}`}
                                    stroke="white" strokeWidth="2"
                                    opacity={dolu ? 0.88 : 1} />
                            );
                        })}
                    </svg>
                    <div className="inline-flex flex-col items-center bg-white border-2 rounded-xl px-5 py-2 shadow-sm"
                        style={{ borderColor: anaRenk }}>
                        <span className="text-2xl font-extrabold leading-none pb-1 border-b-2"
                            style={{ color: anaRenk, borderColor: anaRenk, fontFamily: FONT }}>{pay}</span>
                        <span className="text-2xl font-extrabold leading-none pt-1"
                            style={{ color: anaRenk, fontFamily: FONT }}>{payda}</span>
                    </div>
                </div>
            );
        }

        /* ── SİMETRİ ────────────────────────────────────────────────────── */
        if (tip === 'simetri') {
            return (
                <svg viewBox="0 0 310 175" className="w-full max-w-sm mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 2px 5px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <polygon points="28,142 28,50 102,50 102,82 70,82 70,112 102,112 102,142"
                        fill={`${anaRenk}${FILL_OPACITY_MED}`} stroke={anaRenk} strokeWidth="2.5" />
                    <line x1="155" y1="12" x2="155" y2="164"
                        stroke="#ef4444" strokeWidth="2.5" strokeDasharray="7 4" />
                    <text x="155" y="9" fontSize="10" fill="#ef4444" textAnchor="middle" fontWeight="700">Simetri Ekseni</text>
                    <polygon points="282,142 282,50 208,50 208,82 240,82 240,112 208,112 208,142"
                        fill={`${anaRenk}${FILL_OPACITY_MED}`} stroke={anaRenk} strokeWidth="2.5" />
                    <line x1="60" y1="158" x2="250" y2="158"
                        stroke={anaRenk} strokeWidth="1.5" markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    {veri[0] && <text x="75" y="150" fontSize="11" fill="#475569" textAnchor="middle">{veri[0].etiket}</text>}
                    {veri[1] && <text x="235" y="150" fontSize="11" fill="#475569" textAnchor="middle">{veri[1].etiket}</text>}
                </svg>
            );
        }

        /* ── SAYI DOĞRUSU ───────────────────────────────────────────────── */
        if (tip === 'sayi_dogrusu') {
            const ptVals = veri.filter(v => v.deger !== undefined).map(v => v.deger as number);
            const marked = veri.filter(v => v.deger !== undefined);
            const minVal = Math.min(-5, ...ptVals);
            const maxValD = Math.max(5, ...ptVals);
            const range = maxValD - minVal || 10;
            const W = 460, H = 80, y0 = 44, xL = 24, xR = W - 24;
            const toX = (v: number) => xL + ((v - minVal) / range) * (xR - xL);
            const intSteps: number[] = [];
            for (let v = Math.ceil(minVal); v <= Math.floor(maxValD); v++) intSteps.push(v);
            return (
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-w-xl mx-auto mt-2"
                    style={{ fontFamily: FONT }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <line x1={xL} y1={y0} x2={xR} y2={y0}
                        stroke="#334155" strokeWidth="2.5"
                        markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    {intSteps.map(v => {
                        const x = toX(v);
                        const isZero = v === 0;
                        return (
                            <g key={v}>
                                <line x1={x} y1={y0 - (isZero ? 10 : 6)} x2={x} y2={y0 + (isZero ? 10 : 6)}
                                    stroke={isZero ? '#ef4444' : '#64748b'} strokeWidth={isZero ? 2.5 : 1.5} />
                                <text x={x} y={y0 + 20} fontSize="11"
                                    fill={isZero ? '#ef4444' : '#64748b'}
                                    fontWeight={isZero ? '700' : '400'} textAnchor="middle">{v}</text>
                            </g>
                        );
                    })}
                    {marked.map((v, idx) => {
                        const x = toX(v.deger as number);
                        return (
                            <g key={`m${idx}`}>
                                <circle cx={x} cy={y0} r="7.5" fill={anaRenk} stroke="white" strokeWidth="2"
                                    filter={`url(#shadow-${uid})`} />
                                <text x={x} y={y0 - 14} fontSize="12" fill={anaRenk} fontWeight="700" textAnchor="middle">
                                    {v.etiket}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            );
        }

        /* ── KOORDİNAT DÖNÜŞÜM GRAFİĞİ (Yansıma / Öteleme) ────────────────── */
        if (tip === 'koordinat_donusum') {
            const pts = veri.filter(
                v => v.x !== undefined && v.y !== undefined && v.etiket !== undefined
            ) as Array<{x: number; y: number; etiket: string}>;
            if (pts.length === 0) return null;

            const donusumOzellikler = ozellikler as ({
                yansimaEkseni?: string;
                otelemeVektoru?: { dx: number; dy: number };
            } & typeof ozellikler) | undefined;
            const yansimaEkseni = donusumOzellikler?.yansimaEkseni;
            const otelemeVektoru = donusumOzellikler?.otelemeVektoru;

            // Koordinat aralığını hesapla
            const allCoords = pts.flatMap(p => [Math.abs(p.x), Math.abs(p.y)]);
            const maxCoord = Math.max(...allCoords, 3);
            const range = Math.ceil(maxCoord) + 1;
            const W = 300, H = 300;
            const cx = W / 2, cy = H / 2;
            const step = Math.min(Math.floor((W - 40) / (range * 2)), 28);
            const uid2 = 'donusum';

            const toSvgX = (x: number) => cx + x * step;
            const toSvgY = (y: number) => cy - y * step;

            // Renk paleti: Orijinal=indigo, Yansıma sonrası=emerald, Öteleme sonrası=amber
            const PT_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899'];
            // Ok renkleri: Yansıma oku=emerald, Öteleme oku=amber
            const ARROW_COLORS = ['#10b981', '#f59e0b', '#ec4899'];

            return (
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xs mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 2px 5px #0001)' }}>
                    <defs>
                        <filter id={`shadow-${uid2}`} x="-20%" y="-20%" width="140%" height="140%">
                            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.08" />
                        </filter>
                        {/* Ok marker'ları — her renk için ayrı */}
                        {ARROW_COLORS.map((col, i) => (
                            <marker key={i} id={`arr-${uid2}-${i}`} markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
                                <path d="M0,0 L0,6 L7,3 Z" fill={col} />
                            </marker>
                        ))}
                        {/* Eksen ok marker'ı */}
                        <marker id={`axarr-${uid2}`} markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
                            <path d="M0,0 L0,6 L7,3 Z" fill="#94a3b8" />
                        </marker>
                        <marker id={`axarrl-${uid2}`} markerWidth="9" markerHeight="9" refX="2" refY="3" orient="auto-start-reverse">
                            <path d="M0,0 L0,6 L7,3 Z" fill="#94a3b8" />
                        </marker>
                    </defs>

                    {/* Grid */}
                    {Array.from({ length: range * 2 + 1 }, (_, i) => i - range).flatMap(v => [
                        <line key={`gv${v}`} x1={toSvgX(v)} y1={10} x2={toSvgX(v)} y2={H - 10} stroke="#f1f5f9" strokeWidth="1" />,
                        <line key={`gh${v}`} x1={10} y1={toSvgY(v)} x2={W - 10} y2={toSvgY(v)} stroke="#f1f5f9" strokeWidth="1" />,
                    ])}

                    {/* Eksenler */}
                    <line x1={10} y1={cy} x2={W - 10} y2={cy} stroke="#94a3b8" strokeWidth="1.5"
                        markerEnd={`url(#axarr-${uid2})`} markerStart={`url(#axarrl-${uid2})`} />
                    <line x1={cx} y1={H - 10} x2={cx} y2={10} stroke="#94a3b8" strokeWidth="1.5"
                        markerEnd={`url(#axarr-${uid2})`} markerStart={`url(#axarrl-${uid2})`} />

                    {/* Eksen etiketleri */}
                    <text x={W - 12} y={cy + 13} fontSize="10" fill="#64748b" textAnchor="middle">x</text>
                    <text x={cx + 6} y={13} fontSize="10" fill="#64748b">y</text>
                    <text x={cx - 8} y={cy + 13} fontSize="9" fill="#94a3b8" textAnchor="end">0</text>
                    {Array.from({ length: range * 2 + 1 }, (_, i) => i - range).filter(v => v !== 0).map(v => (
                        <React.Fragment key={`tl${v}`}>
                            <text x={toSvgX(v)} y={cy + 13} fontSize="8" fill="#94a3b8" textAnchor="middle">{v}</text>
                            <text x={cx - 7} y={toSvgY(v) + 3} fontSize="8" fill="#94a3b8" textAnchor="end">{v}</text>
                        </React.Fragment>
                    ))}

                    {/* Yansıma Ekseni vurgusu */}
                    {yansimaEkseni === 'y' && (
                        <line x1={cx} y1={10} x2={cx} y2={H - 10}
                            stroke="#dc2626" strokeWidth="2" strokeDasharray="7 4" opacity="0.75" />
                    )}
                    {yansimaEkseni === 'x' && (
                        <line x1={10} y1={cy} x2={W - 10} y2={cy}
                            stroke="#dc2626" strokeWidth="2" strokeDasharray="7 4" opacity="0.75" />
                    )}
                    {yansimaEkseni && yansimaEkseni !== 'x' && yansimaEkseni !== 'y' && (
                        /* y=x gibi özel eksen: 45° çizgi */
                        <line x1={10} y1={H - 10} x2={W - 10} y2={10}
                            stroke="#dc2626" strokeWidth="2" strokeDasharray="7 4" opacity="0.75" />
                    )}
                    {/* Yansıma ekseni etiketi */}
                    {yansimaEkseni === 'y' && (
                        <text x={cx + 5} y={18} fontSize="9" fill="#dc2626" fontWeight="700">yansıma ekseni</text>
                    )}
                    {yansimaEkseni === 'x' && (
                        <text x={W - 55} y={cy - 5} fontSize="9" fill="#dc2626" fontWeight="700">yansıma ekseni</text>
                    )}

                    {/* Nokta A'dan yansıma eksenine dikme kesik çizgisi */}
                    {pts.length >= 2 && yansimaEkseni === 'y' && (
                        <line
                            x1={toSvgX(pts[0].x)} y1={toSvgY(pts[0].y)}
                            x2={toSvgX(0)} y2={toSvgY(pts[0].y)}
                            stroke="#dc2626" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
                    )}
                    {pts.length >= 2 && yansimaEkseni === 'x' && (
                        <line
                            x1={toSvgX(pts[0].x)} y1={toSvgY(pts[0].y)}
                            x2={toSvgX(pts[0].x)} y2={toSvgY(0)}
                            stroke="#dc2626" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
                    )}

                    {/* Öteleme vektörü — son iki nokta arasında */}
                    {pts.length >= 2 && otelemeVektoru && (() => {
                        const lastIdx = pts.length - 1;
                        const prevIdx = lastIdx - 1;
                        const x1s = toSvgX(pts[prevIdx].x);
                        const y1s = toSvgY(pts[prevIdx].y);
                        const x2s = toSvgX(pts[lastIdx].x);
                        const y2s = toSvgY(pts[lastIdx].y);
                        const arrowIdx = Math.min(lastIdx - 1, ARROW_COLORS.length - 1);
                        // Biraz kısalt uç noktayı ok için
                        const dx2 = x2s - x1s, dy2 = y2s - y1s;
                        const len = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
                        const shorten = 10;
                        const ex = x2s - (dx2 / len) * shorten;
                        const ey = y2s - (dy2 / len) * shorten;
                        return (
                            <line x1={x1s} y1={y1s} x2={ex} y2={ey}
                                stroke={ARROW_COLORS[arrowIdx]}
                                strokeWidth="1.8"
                                markerEnd={`url(#arr-${uid2}-${arrowIdx})`}
                                strokeDasharray="5 3"
                                opacity="0.85" />
                        );
                    })()}

                    {/* Yansıma oku — ilk iki nokta arasında (yaysal gösterim yerine düz ok) */}
                    {pts.length >= 2 && yansimaEkseni && (() => {
                        const x1s = toSvgX(pts[0].x);
                        const y1s = toSvgY(pts[0].y);
                        const x2s = toSvgX(pts[1].x);
                        const y2s = toSvgY(pts[1].y);
                        const dx2 = x2s - x1s, dy2 = y2s - y1s;
                        const len = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
                        const shorten = 10;
                        const ex = x2s - (dx2 / len) * shorten;
                        const ey = y2s - (dy2 / len) * shorten;
                        return (
                            <line x1={x1s} y1={y1s} x2={ex} y2={ey}
                                stroke={ARROW_COLORS[0]}
                                strokeWidth="1.8"
                                markerEnd={`url(#arr-${uid2}-0)`}
                                strokeDasharray="5 3"
                                opacity="0.85" />
                        );
                    })()}

                    {/* Noktalar */}
                    {pts.map((p, idx) => {
                        const px = toSvgX(p.x);
                        const py = toSvgY(p.y);
                        const col = PT_COLORS[idx % PT_COLORS.length];
                        // Etiket konumu — noktalara çarpmaması için yön hesabı
                        const labelX = px + (p.x >= 0 ? 10 : -10);
                        const labelAnchor = p.x >= 0 ? 'start' : 'end';
                        const labelY = py - 8;
                        return (
                            <g key={idx}>
                                <circle cx={px} cy={py} r="7" fill={col} stroke="white" strokeWidth="2"
                                    filter={`url(#shadow-${uid2})`} />
                                {/* Koordinat gösterimi */}
                                <text x={labelX} y={labelY} fontSize="11" fill={col} fontWeight="800"
                                    textAnchor={labelAnchor}
                                    style={{ fontFamily: FONT }}>
                                    {p.etiket}({p.x},{p.y})
                                </text>
                            </g>
                        );
                    })}

                    {/* Öteleme vektörü etiketi */}
                    {otelemeVektoru && (
                        <text x={W - 10} y={H - 10} fontSize="9" fill="#f59e0b" fontWeight="700"
                            textAnchor="end" style={{ fontFamily: FONT }}>
                            ötele({otelemeVektoru.dx > 0 ? '+' : ''}{otelemeVektoru.dx},{otelemeVektoru.dy > 0 ? '+' : ''}{otelemeVektoru.dy})
                        </text>
                    )}
                </svg>
            );
        }

        /* ── KOORDİNAT SİSTEMİ ──────────────────────────────────────────── */
        if (tip === 'koordinat_sistemi') {
            const range = 5;
            const W = 270, H = 270, cx = 135, cy = 135, step = 23;
            return (
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xs mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 2px 5px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    {/* Grid */}
                    {Array.from({ length: range * 2 + 1 }, (_, i) => i - range).flatMap(v => [
                        <line key={`gv${v}`} x1={cx + v * step} y1={8} x2={cx + v * step} y2={H - 8} stroke="#f1f5f9" strokeWidth="1" />,
                        <line key={`gh${v}`} x1={8} y1={cy + v * step} x2={W - 8} y2={cy + v * step} stroke="#f1f5f9" strokeWidth="1" />,
                    ])}
                    {/* Axes */}
                    <line x1={8} y1={cy} x2={W - 8} y2={cy} stroke="#94a3b8" strokeWidth="2"
                        markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    <line x1={cx} y1={H - 8} x2={cx} y2={8} stroke="#94a3b8" strokeWidth="2"
                        markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    {/* Tick labels */}
                    {Array.from({ length: range * 2 + 1 }, (_, i) => i - range).filter(v => v !== 0).map(v => (
                        <React.Fragment key={`tl${v}`}>
                            <text x={cx + v * step} y={cy + 14} fontSize="9" fill="#94a3b8" textAnchor="middle">{v}</text>
                            <text x={cx - 11} y={cy - v * step + 4} fontSize="9" fill="#94a3b8" textAnchor="end">{v}</text>
                        </React.Fragment>
                    ))}
                    <text x={W - 8} y={cy + 14} fontSize="10" fill="#64748b">x</text>
                    <text x={cx + 6} y={12} fontSize="10" fill="#64748b">y</text>
                    <text x={cx - 9} y={cy + 14} fontSize="9" fill="#94a3b8" textAnchor="end">0</text>
                    {/* Points */}
                    {veri.map((v, idx) => {
                        if (v.x === undefined || v.y === undefined) return null;
                        const px = cx + v.x * step, py = cy - v.y * step;
                        const col = COLORS[idx % COLORS.length];
                        return (
                            <g key={idx}>
                                <circle cx={px} cy={py} r="6.5" fill={col} stroke="white" strokeWidth="2"
                                    filter={`url(#shadow-${uid})`} />
                                <text x={px + 10} y={py - 5} fontSize="11" fill={col} fontWeight="700">{v.etiket}</text>
                            </g>
                        );
                    })}
                </svg>
            );
        }

        /* ── KOORDİNAT GRAFİĞİ (Fonksiyon) ─────────────────────────────── */
        if (tip === 'koordinat_grafigi') {
            const pts = veri.filter(v => v.x !== undefined && v.y !== undefined) as Array<{ x: number; y: number; etiket: string; deger?: number }>;
            if (pts.length === 0) return null;
            const allX = pts.map(p => p.x);
            const allY = pts.map(p => p.y);
            const minX = Math.min(...allX), maxX = Math.max(...allX, minX + 1);
            const minY = Math.min(...allY), maxY = Math.max(...allY, minY + 1);
            const W = 320, H = 250, PL = 48, PR = 16, PT = 18, PB = 48;
            const cW = W - PL - PR, cH = H - PT - PB;
            const toSvgX = (x: number) => PL + ((x - minX) / (maxX - minX)) * cW;
            const toSvgY = (y: number) => H - PB - ((y - minY) / (maxY - minY)) * cH;
            const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${toSvgX(p.x)},${toSvgY(p.y)}`).join(' ');
            return (
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm mx-auto mt-2"
                    style={{ fontFamily: FONT }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <GridLines x1={PL} x2={W - PR}
                        yValues={Array.from({ length: 5 }, (_, i) => H - PB - (cH / 4) * i)} />
                    <line x1={PL} y1={PT} x2={PL} y2={H - PB} stroke="#94a3b8" strokeWidth="2" />
                    <line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke="#94a3b8" strokeWidth="2" />
                    {pts.length >= 2 && (
                        <path d={linePath} fill="none" stroke={anaRenk} strokeWidth="2.5" strokeLinejoin="round" />
                    )}
                    {pts.map((p, idx) => (
                        <g key={idx}>
                            <circle cx={toSvgX(p.x)} cy={toSvgY(p.y)} r="5.5" fill={anaRenk} stroke="white" strokeWidth="2" />
                            <text x={toSvgX(p.x)} y={H - PB + 15} fontSize="10" fill="#475569" textAnchor="middle">{p.x}</text>
                            <text x={PL - 7} y={toSvgY(p.y) + 4} fontSize="10" fill="#475569" textAnchor="end">{p.y}</text>
                        </g>
                    ))}
                </svg>
            );
        }

        /* ── VENN DİYAGRAMI ─────────────────────────────────────────────── */
        if (tip === 'venn_diyagrami') {
            const setA = veri.filter(v => v.nesne === 'A' || v.nesne === 'sadece_A' || v.nesne === 'sol');
            const setB = veri.filter(v => v.nesne === 'B' || v.nesne === 'sadece_B' || v.nesne === 'sag');
            const setAB = veri.filter(v => v.nesne === 'AB' || v.nesne === 'kesisim' || v.nesne === 'ortak');
            const labelA = ozellikler?.etiketler?.[0] ?? 'A';
            const labelB = ozellikler?.etiketler?.[1] ?? 'B';
            return (
                <svg viewBox="0 0 330 210" className="w-full max-w-sm mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 3px 8px #0002)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <defs>
                        <clipPath id={`clipA-${uid}`}><circle cx="125" cy="108" r="76" /></clipPath>
                    </defs>
                    <circle cx="125" cy="108" r="76" fill="#dbeafe" stroke="#3b82f6" strokeWidth="2.5" opacity="0.78" />
                    <circle cx="205" cy="108" r="76" fill="#fce7f3" stroke="#ec4899" strokeWidth="2.5" opacity="0.78" />
                    <circle cx="205" cy="108" r="76" fill="#e9d5ff" stroke="none" opacity="0.5"
                        clipPath={`url(#clipA-${uid})`} />
                    <text x="90" y="42" fontSize="14" fill="#1d4ed8" fontWeight="700" textAnchor="middle">{labelA}</text>
                    <text x="240" y="42" fontSize="14" fill="#be185d" fontWeight="700" textAnchor="middle">{labelB}</text>
                    {setA.map((item, i) => (
                        <text key={i} x="94" y={84 + i * 17} fontSize="11" fill="#1e3a8a" textAnchor="middle">{item.etiket}</text>
                    ))}
                    {setAB.map((item, i) => (
                        <text key={i} x="165" y={90 + i * 17} fontSize="11" fill="#4c1d95" fontWeight="700" textAnchor="middle">{item.etiket}</text>
                    ))}
                    {setB.map((item, i) => (
                        <text key={i} x="236" y={84 + i * 17} fontSize="11" fill="#831843" textAnchor="middle">{item.etiket}</text>
                    ))}
                    {ozellikler?.kenarlar?.[0] !== undefined && (
                        <text x="94" y="164" fontSize="12" fill="#1d4ed8" fontWeight="700" textAnchor="middle">n={ozellikler.kenarlar[0]}</text>
                    )}
                    {ozellikler?.kenarlar?.[1] !== undefined && (
                        <text x="236" y="164" fontSize="12" fill="#be185d" fontWeight="700" textAnchor="middle">n={ozellikler.kenarlar[1]}</text>
                    )}
                </svg>
            );
        }

        /* ── OLASILIK ÇARKI ─────────────────────────────────────────────── */
        if (tip === 'olaslik_cark') {
            const total = veri.reduce((s, v) => s + toNum(v.deger), 0) || 1;
            const cx = 110, cy = 110, R = 92;
            let startA = -90;
            return (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-5 mt-3">
                    <svg viewBox="0 0 220 220" className="w-44 h-44 flex-shrink-0"
                        style={{ fontFamily: FONT, filter: 'drop-shadow(0 5px 14px #0003)' }}>
                        <SvgDefs id={uid} color={anaRenk} />
                        {veri.map((item, idx) => {
                            const val = toNum(item.deger);
                            const angle = (val / total) * 360;
                            const endA = startA + angle;
                            const midA = startA + angle / 2;
                            const rad = Math.PI / 180;
                            const x1 = cx + R * Math.cos(startA * rad);
                            const y1 = cy + R * Math.sin(startA * rad);
                            const x2 = cx + R * Math.cos(endA * rad);
                            const y2 = cy + R * Math.sin(endA * rad);
                            const large = angle > 180 ? 1 : 0;
                            const col = COLORS[idx % COLORS.length];
                            const lx = cx + (R * 0.62) * Math.cos(midA * rad);
                            const ly = cy + (R * 0.62) * Math.sin(midA * rad);
                            const pctVal = Math.round((val / total) * 100);
                            startA = endA;
                            return (
                                <g key={idx}>
                                    <path d={`M${cx},${cy} L${x1},${y1} A${R},${R} 0 ${large} 1 ${x2},${y2} Z`}
                                        fill={col} stroke="white" strokeWidth="2.5" opacity="0.88" />
                                    {pctVal >= 6 && (
                                        <text x={lx} y={ly + 4} fontSize="10" fill="white"
                                            fontWeight="700" textAnchor="middle">{pctVal}%</text>
                                    )}
                                </g>
                            );
                        })}
                        {/* Spinner needle */}
                        <line x1={cx} y1={cy} x2={cx} y2={cy - R + 10}
                            stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round"
                            markerEnd={`url(#arrow-${uid})`} />
                        <circle cx={cx} cy={cy} r="7" fill="#1e293b" />
                        <circle cx={cx} cy={cy} r="3" fill="white" />
                    </svg>
                    <div className="flex flex-col gap-1.5 text-xs">
                        {veri.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: COLORS[idx % COLORS.length] }} />
                                <span style={{ fontFamily: FONT, color: '#374151' }}>
                                    {item.etiket}: <strong>{item.deger}</strong> ({Math.round((toNum(item.deger) / total) * 100)}%)
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            );
        }

        /* ── KESİŞEN DOĞRULAR / AÇILAR KAVŞAĞI ────────────────────────────────────────── */
        if (tip === 'kesisen_dogrular' || tip === 'acilar_kavsagi') {
            const aciDegerleri = ozellikler?.acilar || [];
            const isimler = ozellikler?.etiketler || ['d1', 'd2'];
            return (
                <svg viewBox="0 0 240 200" className="w-full max-w-xs mx-auto mt-2" style={{ fontFamily: FONT, filter: 'drop-shadow(0 2px 4px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    {/* Doğrular */}
                    <line x1="20" y1="40" x2="220" y2="160" stroke={anaRenk} strokeWidth="2.5" markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    <line x1="40" y1="170" x2="200" y2="30" stroke={anaRenk} strokeWidth="2.5" markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    
                    {/* Doğru İsimleri */}
                    <text x="30" y="30" fontSize="12" fill={anaRenk} fontWeight="bold">{isimler[0] || 'd1'}</text>
                    <text x="200" y="20" fontSize="12" fill={anaRenk} fontWeight="bold">{isimler[1] || 'd2'}</text>

                    {/* Merkez Kesişim Noktası */}
                    <circle cx="120" cy="100" r="4" fill="#0f172a" />
                    <text x="120" y="90" fontSize="12" fill="#0f172a" fontWeight="bold" textAnchor="middle">O</text>

                    {/* Açı Yayları ve Değerleri */}
                    {aciDegerleri[0] && (
                        <>
                            <path d="M 135 109 A 20 20 0 0 0 135 91" fill="none" stroke="#ef4444" strokeWidth="2" />
                            <text x="155" y="105" fontSize="11" fill="#ef4444" fontWeight="bold">{aciDegerleri[0]}°</text>
                        </>
                    )}
                    {aciDegerleri[1] && (
                        <>
                            <path d="M 105 109 A 20 20 0 0 1 105 91" fill="none" stroke="#3b82f6" strokeWidth="2" />
                            <text x="85" y="105" fontSize="11" fill="#3b82f6" fontWeight="bold">{aciDegerleri[1]}°</text>
                        </>
                    )}
                    {aciDegerleri[2] && (
                        <>
                            <path d="M 109 85 A 20 20 0 0 1 131 85" fill="none" stroke="#10b981" strokeWidth="2" />
                            <text x="120" y="75" fontSize="11" fill="#10b981" fontWeight="bold" textAnchor="middle">{aciDegerleri[2]}°</text>
                        </>
                    )}
                    {aciDegerleri[3] && (
                        <>
                            <path d="M 109 115 A 20 20 0 0 0 131 115" fill="none" stroke="#f59e0b" strokeWidth="2" />
                            <text x="120" y="135" fontSize="11" fill="#f59e0b" fontWeight="bold" textAnchor="middle">{aciDegerleri[3]}°</text>
                        </>
                    )}
                </svg>
            );
        }

        /* ── PARALEL DOĞRULAR ────────────────────────────────────────── */
        if (tip === 'paralel_dogrular') {
            const isimler = ozellikler?.etiketler || ['d1', 'd2'];
            const kesen = ozellikler?.kenarlar?.[0] ? true : false; // Eğer bir özellik varsa kesen doğru çiz
            const aci = ozellikler?.acilar?.[0];

            return (
                <svg viewBox="0 0 240 180" className="w-full max-w-xs mx-auto mt-2" style={{ fontFamily: FONT, filter: 'drop-shadow(0 2px 4px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    {/* Paralel Doğrular */}
                    <line x1="20" y1="60" x2="220" y2="60" stroke={anaRenk} strokeWidth="2.5" markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    <line x1="20" y1="120" x2="220" y2="120" stroke={anaRenk} strokeWidth="2.5" markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    
                    <text x="25" y="50" fontSize="12" fill={anaRenk} fontWeight="bold">{isimler[0] || 'd1'}</text>
                    <text x="25" y="110" fontSize="12" fill={anaRenk} fontWeight="bold">{isimler[1] || 'd2'}</text>
                    <text x="200" y="95" fontSize="14" fill={anaRenk} fontWeight="bold">d1 // d2</text>

                    {/* Kesen Doğru (varsa) */}
                    {kesen && (
                        <>
                            <line x1="80" y1="20" x2="160" y2="160" stroke="#0f172a" strokeWidth="2" markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                            <text x="75" y="15" fontSize="12" fill="#0f172a" fontWeight="bold">d3</text>
                            
                            {/* Açı (varsa) */}
                            {aci && (
                                <>
                                    <path d="M 115 60 A 15 15 0 0 0 105 45" fill="none" stroke="#ef4444" strokeWidth="2" />
                                    <text x="120" y="45" fontSize="11" fill="#ef4444" fontWeight="bold">{aci}°</text>
                                </>
                            )}
                        </>
                    )}
                </svg>
            );
        }

        /* ── KÜP ────────────────────────────────────────── */
        if (tip === 'kup' || tip === 'dikdortgenler_prizmasi') {
            const isRect = tip === 'dikdortgenler_prizmasi';
            const w = isRect ? 120 : 80;
            const h = 80;
            const d = 40; // derinlik
            const ox = 60;
            const oy = 60;
            const geo = parseGeometryVeri(veri);
            const kenarlar = (ozellikler?.kenarlar || geo.edgeLengths).filter((k: number | string) => k !== null && k !== undefined && String(k).trim() !== '' && String(k).toLowerCase() !== 'null');

            return (
                <svg viewBox="0 0 240 220" className="w-full max-w-xs mx-auto mt-2" style={{ fontFamily: FONT, filter: 'drop-shadow(0 4px 10px #0002)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    
                    {/* Arka Yüz (Noktalı Çizgiler) */}
                    <rect x={ox + d} y={oy - d} width={w} height={h} fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                    <line x1={ox} y1={oy + h} x2={ox + d} y2={oy + h - d} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                    <line x1={ox + w} y1={oy + h} x2={ox + w + d} y2={oy + h - d} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                    <line x1={ox} y1={oy} x2={ox + d} y2={oy - d} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                    
                    {/* Ön Yüz ve Üst/Yan Yüzeyler (Katı Çizgiler & Gradient) */}
                    <polygon points={`${ox},${oy} ${ox+w},${oy} ${ox+w+d},${oy-d} ${ox+d},${oy-d}`} fill={`${anaRenk}33`} stroke={anaRenk} strokeWidth="2" strokeLinejoin="round" />
                    <polygon points={`${ox+w},${oy} ${ox+w},${oy+h} ${ox+w+d},${oy+h-d} ${ox+w+d},${oy-d}`} fill={`${anaRenk}1A`} stroke={anaRenk} strokeWidth="2" strokeLinejoin="round" />
                    <rect x={ox} y={oy} width={w} height={h} fill={`url(#shapeFill-${uid})`} stroke={anaRenk} strokeWidth="2.5" strokeLinejoin="round" />
                    
                    {/* Ölçüler */}
                    {kenarlar[0] && (
                        <text x={ox + w/2} y={oy + h + 15} fontSize="12" fill="#1e293b" fontWeight="bold" textAnchor="middle">{kenarlar[0]}</text>
                    )}
                    {kenarlar[1] && (
                        <text x={ox - 15} y={oy + h/2 + 5} fontSize="12" fill="#1e293b" fontWeight="bold" textAnchor="end">{kenarlar[1]}</text>
                    )}
                    {kenarlar[2] && (
                        <text x={ox + w + d/2 + 10} y={oy + h - d/2} fontSize="12" fill="#1e293b" fontWeight="bold" transform={`rotate(-45, ${ox + w + d/2 + 10}, ${oy + h - d/2})`}>{kenarlar[2]}</text>
                    )}
                </svg>
            );
        }

        /* ── SİLİNDİR ────────────────────────────────────────── */
        if (tip === 'silindir') {
            const ox = 120;
            const oy = 60;
            const w = 80; // Elips genişliği
            const h = 25; // Elips yüksekliği
            const bodyH = 100;
            const r = ozellikler?.yaricap;
            const yukseklik = ozellikler?.kenarlar?.[0];

            return (
                <svg viewBox="0 0 240 240" className="w-full max-w-xs mx-auto mt-2" style={{ fontFamily: FONT, filter: 'drop-shadow(0 4px 10px #0002)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    
                    {/* Arka Alt Elips Yayı (Noktalı) */}
                    <path d={`M ${ox-w/2} ${oy+bodyH} A ${w/2} ${h/2} 0 0 1 ${ox+w/2} ${oy+bodyH}`} fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                    
                    {/* Ön Alt Elips Yayı */}
                    <path d={`M ${ox-w/2} ${oy+bodyH} A ${w/2} ${h/2} 0 0 0 ${ox+w/2} ${oy+bodyH}`} fill={`${anaRenk}1A`} stroke={anaRenk} strokeWidth="2.5" />
                    
                    {/* Gövde */}
                    <path d={`M ${ox-w/2} ${oy} L ${ox-w/2} ${oy+bodyH} A ${w/2} ${h/2} 0 0 0 ${ox+w/2} ${oy+bodyH} L ${ox+w/2} ${oy} Z`} fill={`url(#shapeFill-${uid})`} opacity="0.6" />
                    <line x1={ox-w/2} y1={oy} x2={ox-w/2} y2={oy+bodyH} stroke={anaRenk} strokeWidth="2.5" />
                    <line x1={ox+w/2} y1={oy} x2={ox+w/2} y2={oy+bodyH} stroke={anaRenk} strokeWidth="2.5" />
                    
                    {/* Üst Elips */}
                    <ellipse cx={ox} cy={oy} rx={w/2} ry={h/2} fill={`${anaRenk}33`} stroke={anaRenk} strokeWidth="2.5" />
                    
                    {/* Yarıçap Çizgisi ve Etiketi */}
                    <circle cx={ox} cy={oy} r="3" fill="#1e293b" />
                    <line x1={ox} y1={oy} x2={ox+w/2} y2={oy} stroke="#1e293b" strokeWidth="1.5" strokeDasharray="2 2" />
                    {r && <text x={ox + w/4} y={oy - 5} fontSize="12" fill="#1e293b" fontWeight="bold" textAnchor="middle">r = {r}</text>}
                    
                    {/* Yükseklik Etiketi */}
                    {yukseklik && (
                        <>
                            <line x1={ox+w/2 + 10} y1={oy} x2={ox+w/2 + 10} y2={oy+bodyH} stroke="#94a3b8" strokeWidth="1.5" markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                            <text x={ox+w/2 + 20} y={oy + bodyH/2} fontSize="12" fill="#1e293b" fontWeight="bold">h = {yukseklik}</text>
                        </>
                    )}
                </svg>
            );
        }

        /* ── KONİ ───────────────────────────────────────────── */
        if (tip === 'koni') {
            const ox = 120;
            const apexY = 35;
            const baseY = 165;
            const rx = 55;
            const ry = 18;
            const geo = parseGeometryVeri(veri);
            const r = ozellikler?.yaricap ?? geo.radius;
            const h = ozellikler?.kenarlar?.[0] ?? geo.edgeLengths[0];

            return (
                <svg viewBox="0 0 240 215" className="w-full max-w-xs mx-auto mt-2" style={{ fontFamily: FONT, filter: 'drop-shadow(0 4px 10px #0002)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <path d={`M ${ox - rx} ${baseY} A ${rx} ${ry} 0 0 1 ${ox + rx} ${baseY}`} fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                    <path d={`M ${ox} ${apexY} L ${ox - rx} ${baseY} A ${rx} ${ry} 0 0 0 ${ox + rx} ${baseY} Z`} fill={`url(#shapeFill-${uid})`} stroke={anaRenk} strokeWidth="2.5" strokeLinejoin="round" />
                    <line x1={ox} y1={apexY} x2={ox} y2={baseY} stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
                    <line x1={ox} y1={baseY} x2={ox + rx} y2={baseY} stroke="#1e293b" strokeWidth="1.5" strokeDasharray="2 2" />
                    <circle cx={ox} cy={baseY} r="3" fill="#1e293b" />
                    {r && <text x={ox + rx / 2} y={baseY + 24} fontSize="11" fill="#1e293b" fontWeight="bold" textAnchor="middle">r = {r}</text>}
                    {h && <text x={ox + 10} y={(apexY + baseY) / 2 + 4} fontSize="11" fill="#475569" fontWeight="bold">h = {h}</text>}
                </svg>
            );
        }

        /* ── PİRAMİT (Kare Tabanlı) ──────────────────────────── */
        if (tip === 'piramit') {
            const apex = { x: 120, y: 32 };
            const p1 = { x: 55, y: 168 };
            const p2 = { x: 155, y: 168 };
            const p3 = { x: 192, y: 136 };
            const p4 = { x: 92, y: 136 };
            const geo = parseGeometryVeri(veri);
            const kenarlar = ozellikler?.kenarlar || geo.edgeLengths;

            return (
                <svg viewBox="0 0 240 210" className="w-full max-w-xs mx-auto mt-2" style={{ fontFamily: FONT, filter: 'drop-shadow(0 4px 10px #0002)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <line x1={p1.x} y1={p1.y} x2={p4.x} y2={p4.y} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                    <line x1={p4.x} y1={p4.y} x2={p3.x} y2={p3.y} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                    <line x1={apex.x} y1={apex.y} x2={p4.x} y2={p4.y} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                    <polygon points={`${apex.x},${apex.y} ${p1.x},${p1.y} ${p2.x},${p2.y}`} fill={`url(#shapeFill-${uid})`} stroke={anaRenk} strokeWidth="2.5" strokeLinejoin="round" />
                    <polygon points={`${apex.x},${apex.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`} fill={`${anaRenk}22`} stroke={anaRenk} strokeWidth="2.5" strokeLinejoin="round" />
                    {kenarlar[0] && <text x={(p1.x + p2.x) / 2} y={p1.y + 18} fontSize="11" fill="#1e293b" fontWeight="bold" textAnchor="middle">{kenarlar[0]}</text>}
                    {kenarlar[1] && <text x={apex.x - 24} y={108} fontSize="11" fill="#475569" fontWeight="bold">h = {kenarlar[1]}</text>}
                </svg>
            );
        }

        /* ── NESNE GRAFİĞİ (Emoji/İkon Tabanlı) ────────────────────────── */
        if (tip === 'nesne_grafigi') {
            const maxVal = veri.reduce((max, v) => Math.max(max, toNum(v.deger)), 1);
            const skalaFactor = maxVal > 10 ? Math.ceil(maxVal / 5) : 1;
            return (
                <div className="w-full mt-3 overflow-x-auto">
                    <div className="flex flex-col gap-2 min-w-[280px]">
                        {veri.map((item, idx) => {
                            const count = Math.round(toNum(item.deger) / skalaFactor);
                            const emoji = item.nesne || '⬛';
                            return (
                                <div key={idx} className="flex items-center gap-2">
                                    <span className="text-[11px] font-semibold text-gray-600 min-w-[80px] text-right shrink-0"
                                        style={{ fontFamily: FONT }}>
                                        {item.etiket}
                                    </span>
                                    <div className="flex flex-wrap gap-0.5">
                                        {Array.from({ length: count }).map((_, i) => (
                                            <span key={i} className="text-lg leading-none">{emoji}</span>
                                        ))}
                                    </div>
                                    <span className="text-[10px] text-gray-400 ml-1">({item.deger})</span>
                                </div>
                            );
                        })}
                    </div>
                    {skalaFactor > 1 && (
                        <p className="text-[10px] text-gray-400 mt-2 text-center" style={{ fontFamily: FONT }}>
                            Her {veri[0]?.nesne || 'ikon'} = {skalaFactor} adet
                        </p>
                    )}
                </div>
            );
        }

        /* ── IŞIN (tek yönlü) ───────────────────────────────────────────── */
        if (tip === 'isin') {
            const geo = parseGeometryVeri(veri);
            const _stripSuffix = (s: string) => s.replace(/\s*(Noktası|Köşesi|noktası|köşesi)/g, '').trim();
            const A = veri[0]?.etiket ? stripVertexSuffix(veri[0].etiket) || geo.vertexLabels[0] || 'A' : geo.vertexLabels[0] || 'A';
            const B = veri[1]?.etiket ? stripVertexSuffix(veri[1].etiket) || geo.vertexLabels[1] || 'B' : geo.vertexLabels[1] || 'B';
            return (
                <svg viewBox="0 0 340 80" className="w-full max-w-sm mx-auto mt-2" style={{ fontFamily: FONT }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <line x1="52" y1="40" x2="300" y2="40"
                        stroke={anaRenk} strokeWidth="3" strokeLinecap="round"
                        markerEnd={`url(#arrow-${uid})`} />
                    <circle cx="52" cy="40" r="5.5" fill={anaRenk} stroke="white" strokeWidth="1.5" />
                    <text x="52" y="26" fontSize="14" fill="#1e293b" fontWeight="700" textAnchor="middle">{A}</text>
                    <text x="290" y="26" fontSize="14" fill="#1e293b" fontWeight="700" textAnchor="middle">{B}</text>
                </svg>
            );
        }

        /* ── DOĞRU (sonsuz, çift yönlü) ────────────────────────────────── */
        if (tip === 'dogru') {
            const geo = parseGeometryVeri(veri);
            const isimler = ozellikler?.etiketler ?? geo.vertexLabels;
            const dogruAdi = isimler[0] ?? (veri[0]?.etiket || 'd');
            return (
                <svg viewBox="0 0 340 80" className="w-full max-w-sm mx-auto mt-2" style={{ fontFamily: FONT }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <line x1="20" y1="40" x2="320" y2="40"
                        stroke={anaRenk} strokeWidth="3" strokeLinecap="round"
                        markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    {veri.slice(0, 2).map((v, idx) => {
                        const px = idx === 0 ? 110 : 230;
                        return (
                            <g key={idx}>
                                <circle cx={px} cy="40" r="4" fill={anaRenk} />
                                <text x={px} y="26" fontSize="13" fill="#1e293b" fontWeight="700" textAnchor="middle">
                                    {stripVertexSuffix(v.etiket)}
                                </text>
                            </g>
                        );
                    })}
                    <text x="16" y="60" fontSize="11" fill={anaRenk} fontWeight="700">{dogruAdi}</text>
                </svg>
            );
        }

        /* ── DİK KESİŞEN DOĞRULAR (90° açılı) ─────────────────────────── */
        if (tip === 'dik_kesisen_dogrular') {
            const isimler = ozellikler?.etiketler || ['d1', 'd2'];
            return (
                <svg viewBox="0 0 240 200" className="w-full max-w-xs mx-auto mt-2"
                    style={{ fontFamily: FONT, filter: 'drop-shadow(0 2px 4px #0001)' }}>
                    <SvgDefs id={uid} color={anaRenk} />
                    <line x1="20" y1="100" x2="220" y2="100"
                        stroke={anaRenk} strokeWidth="2.5"
                        markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    <line x1="120" y1="20" x2="120" y2="180"
                        stroke={anaRenk} strokeWidth="2.5"
                        markerStart={`url(#arrowL-${uid})`} markerEnd={`url(#arrow-${uid})`} />
                    {/* 90° işareti */}
                    <polyline points="120,100 132,100 132,112 120,112"
                        fill="none" stroke={anaRenk} strokeWidth="2" />
                    <text x="210" y="90" fontSize="12" fill={anaRenk} fontWeight="bold">{isimler[0] || 'd1'}</text>
                    <text x="128" y="18" fontSize="12" fill={anaRenk} fontWeight="bold">{isimler[1] || 'd2'}</text>
                    <circle cx="120" cy="100" r="4" fill={anaRenk} />
                    <text x="110" y="94" fontSize="10" fill="#0f172a" fontWeight="bold" textAnchor="end">O</text>
                </svg>
            );
        }

        /* ── DEFAULT fallback ───────────────────────────────────────────── */
        return (
            <div className="flex flex-wrap gap-2 mt-3">
                {veri.map((v, idx) => (
                    <div key={idx} className="rounded-xl px-3 py-2 text-sm border shadow-sm"
                        style={{ borderColor: COLORS[idx % COLORS.length] + '50', background: COLORS[idx % COLORS.length] + '10', fontFamily: FONT }}>
                        <span className="font-bold" style={{ color: COLORS[idx % COLORS.length] }}>{v.etiket}:</span>{' '}
                        <span className="text-gray-700">{v.deger}{v.birim ? ` ${v.birim}` : ''}</span>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className={`relative my-5 p-6 bg-gradient-to-b from-slate-50/80 to-white backdrop-blur-xl border border-slate-200/60 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] print:shadow-none print:border-slate-300 print:bg-transparent overflow-hidden ${className}`}>
            {/* Ultra Premium Background Grid Effect */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03] print:hidden" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '16px 16px' }} />
            <div className="relative z-10">
                {baslik && (
                    <h4 className="text-[15px] font-extrabold text-center text-slate-800 tracking-tight mb-1" style={{ fontFamily: FONT }}>{baslik}</h4>
                )}
                {not && (
                    <p className="text-[11px] font-medium text-center text-slate-500 mb-4 bg-slate-100/50 inline-block px-3 py-1 rounded-full mx-auto block max-w-fit" style={{ fontFamily: FONT }}>{not}</p>
                )}
                <div className="bg-white/40 rounded-2xl p-2 shadow-inner border border-slate-50/50">
                    {renderContent()}
                </div>
            </div>
        </div>
    );
};
