/**
 * Pedagojik & Görsel Vektör Damgaları (Saf SVG).
 *
 * Tüm SVG'ler WCAG AA/AAA yüksek kontrastlı, disleksi dostu pastel tonlarla
 * (sabit #1E293B çizgi, #4F46E5 / #0D9488 / #F59E0B vurgular) tasarlanmıştır.
 * Fabric.js `loadSVGFromString` ile doğrudan düzenlenebilir vektör nesnesi olarak eklenir.
 */

export interface VectorStamp {
  id: string;
  label: string;
  category: 'pedagoji' | 'matematik' | 'genel';
  svg: string;
}

export const VECTOR_STAMPS: VectorStamp[] = [
  {
    id: 'speech-bubble',
    label: 'Konuşma Balonu',
    category: 'genel',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 140" width="220" height="140">
  <path d="M24 16 H196 A16 16 0 0 1 212 32 V92 A16 16 0 0 1 196 108 H84 L52 132 L58 108 H24 A16 16 0 0 1 8 92 V32 A16 16 0 0 1 24 16 Z" fill="#EEF2FF" stroke="#4F46E5" stroke-width="3" stroke-linejoin="round"/>
</svg>`,
  },
  {
    id: 'check-badge',
    label: 'Başarı Rozeti',
    category: 'pedagoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <circle cx="60" cy="60" r="50" fill="#ECFDF5" stroke="#0D9488" stroke-width="4"/>
  <circle cx="60" cy="60" r="40" fill="none" stroke="#14B8A6" stroke-width="2" stroke-dasharray="6 4"/>
  <path d="M38 62 L53 77 L84 44" fill="none" stroke="#0F766E" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,
  },
  {
    id: 'focus-frame',
    label: 'Dikkat Çerçevesi',
    category: 'pedagoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 120" width="280" height="120">
  <rect x="8" y="14" width="264" height="98" rx="14" fill="#FFFBEB" stroke="#F59E0B" stroke-width="3"/>
  <rect x="24" y="4" width="92" height="22" rx="11" fill="#F59E0B"/>
  <circle cx="38" cy="15" r="4" fill="#FFFFFF"/>
</svg>`,
  },
  {
    id: 'number-line',
    label: 'Sayı Doğrusu (0-10)',
    category: 'matematik',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 70" width="440" height="70">
  <line x1="20" y1="32" x2="420" y2="32" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>
  <polygon points="424,32 414,26 414,38" fill="#1E293B"/>
  <polygon points="16,32 26,26 26,38" fill="#1E293B"/>
  <line x1="40" y1="22" x2="40" y2="42" stroke="#4F46E5" stroke-width="2.5"/>
  <line x1="76" y1="24" x2="76" y2="40" stroke="#1E293B" stroke-width="2"/>
  <line x1="112" y1="24" x2="112" y2="40" stroke="#1E293B" stroke-width="2"/>
  <line x1="148" y1="24" x2="148" y2="40" stroke="#1E293B" stroke-width="2"/>
  <line x1="184" y1="24" x2="184" y2="40" stroke="#1E293B" stroke-width="2"/>
  <line x1="220" y1="20" x2="220" y2="44" stroke="#4F46E5" stroke-width="2.5"/>
  <line x1="256" y1="24" x2="256" y2="40" stroke="#1E293B" stroke-width="2"/>
  <line x1="292" y1="24" x2="292" y2="40" stroke="#1E293B" stroke-width="2"/>
  <line x1="328" y1="24" x2="328" y2="40" stroke="#1E293B" stroke-width="2"/>
  <line x1="364" y1="24" x2="364" y2="40" stroke="#1E293B" stroke-width="2"/>
  <line x1="400" y1="22" x2="400" y2="42" stroke="#4F46E5" stroke-width="2.5"/>
</svg>`,
  },
  {
    id: 'fraction-circle',
    label: 'Kesir Çemberi (4/4)',
    category: 'matematik',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140" width="140" height="140">
  <circle cx="70" cy="70" r="56" fill="#FFFFFF" stroke="#1E293B" stroke-width="3"/>
  <path d="M70 70 L70 14 A56 56 0 0 1 126 70 Z" fill="#C7D2FE" stroke="#1E293B" stroke-width="2"/>
  <line x1="70" y1="14" x2="70" y2="126" stroke="#1E293B" stroke-width="2.5"/>
  <line x1="14" y1="70" x2="126" y2="70" stroke="#1E293B" stroke-width="2.5"/>
  <circle cx="70" cy="70" r="4" fill="#1E293B"/>
</svg>`,
  },
  {
    id: 'clock-face',
    label: 'Boş Saat Kadranı',
    category: 'matematik',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
  <circle cx="80" cy="80" r="68" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
  <circle cx="80" cy="80" r="60" fill="none" stroke="#CBD5E1" stroke-width="1.5"/>
  <line x1="80" y1="16" x2="80" y2="28" stroke="#4F46E5" stroke-width="3"/>
  <line x1="80" y1="132" x2="80" y2="144" stroke="#4F46E5" stroke-width="3"/>
  <line x1="16" y1="80" x2="28" y2="80" stroke="#4F46E5" stroke-width="3"/>
  <line x1="132" y1="80" x2="144" y2="80" stroke="#4F46E5" stroke-width="3"/>
  <circle cx="80" cy="80" r="5" fill="#1E293B"/>
</svg>`,
  },
  {
    id: 'five-w-one-h',
    label: '5N1K Şema Kutusu',
    category: 'pedagoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 150" width="260" height="150">
  <rect x="8" y="8" width="244" height="134" rx="12" fill="#F8FAFC" stroke="#4F46E5" stroke-width="2.5"/>
  <line x1="8" y1="42" x2="252" y2="42" stroke="#4F46E5" stroke-width="2"/>
  <line x1="130" y1="42" x2="130" y2="142" stroke="#CBD5E1" stroke-width="1.5"/>
  <line x1="8" y1="92" x2="252" y2="92" stroke="#CBD5E1" stroke-width="1.5"/>
</svg>`,
  },
  {
    id: 'grid-4x4',
    label: '4×4 Eşleştirme Izgarası',
    category: 'matematik',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180">
  <rect x="10" y="10" width="160" height="160" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.5"/>
  <line x1="50" y1="10" x2="50" y2="170" stroke="#94A3B8" stroke-width="1.5"/>
  <line x1="90" y1="10" x2="90" y2="170" stroke="#94A3B8" stroke-width="1.5"/>
  <line x1="130" y1="10" x2="130" y2="170" stroke="#94A3B8" stroke-width="1.5"/>
  <line x1="10" y1="50" x2="170" y2="50" stroke="#94A3B8" stroke-width="1.5"/>
  <line x1="10" y1="90" x2="170" y2="90" stroke="#94A3B8" stroke-width="1.5"/>
  <line x1="10" y1="130" x2="170" y2="130" stroke="#94A3B8" stroke-width="1.5"/>
</svg>`,
  },
  {
    id: 'syllable-box',
    label: '3\'lü Hece Kutusu',
    category: 'pedagoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 72" width="300" height="72">
  <rect x="8" y="8" width="88" height="56" rx="10" fill="#EEF2FF" stroke="#4F46E5" stroke-width="2.5"/>
  <rect x="106" y="8" width="88" height="56" rx="10" fill="#ECFDF5" stroke="#0D9488" stroke-width="2.5"/>
  <rect x="204" y="8" width="88" height="56" rx="10" fill="#FFFBEB" stroke="#F59E0B" stroke-width="2.5"/>
</svg>`,
  },
  {
    id: 'fraction-bar',
    label: 'Kesir Şeridi (5/5)',
    category: 'matematik',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 64" width="320" height="64">
  <rect x="10" y="10" width="300" height="44" rx="4" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.5"/>
  <rect x="10" y="10" width="120" height="44" fill="#C7D2FE" stroke="#1E293B" stroke-width="1.5"/>
  <line x1="70" y1="10" x2="70" y2="54" stroke="#1E293B" stroke-width="2"/>
  <line x1="130" y1="10" x2="130" y2="54" stroke="#1E293B" stroke-width="2"/>
  <line x1="190" y1="10" x2="190" y2="54" stroke="#1E293B" stroke-width="2"/>
  <line x1="250" y1="10" x2="250" y2="54" stroke="#1E293B" stroke-width="2"/>
</svg>`,
  },
  {
    id: 'coord-plane',
    label: 'Koordinat Düzlemi',
    category: 'matematik',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="10" y="10" width="180" height="180" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1"/>
  <line x1="40" y1="10" x2="40" y2="190" stroke="#E2E8F0" stroke-width="1"/>
  <line x1="70" y1="10" x2="70" y2="190" stroke="#E2E8F0" stroke-width="1"/>
  <line x1="130" y1="10" x2="130" y2="190" stroke="#E2E8F0" stroke-width="1"/>
  <line x1="160" y1="10" x2="160" y2="190" stroke="#E2E8F0" stroke-width="1"/>
  <line x1="10" y1="40" x2="190" y2="40" stroke="#E2E8F0" stroke-width="1"/>
  <line x1="10" y1="70" x2="190" y2="70" stroke="#E2E8F0" stroke-width="1"/>
  <line x1="10" y1="130" x2="190" y2="130" stroke="#E2E8F0" stroke-width="1"/>
  <line x1="10" y1="160" x2="190" y2="160" stroke="#E2E8F0" stroke-width="1"/>
  <line x1="10" y1="100" x2="190" y2="100" stroke="#1E293B" stroke-width="2.5"/>
  <line x1="100" y1="10" x2="100" y2="190" stroke="#1E293B" stroke-width="2.5"/>
  <polygon points="194,100 184,95 184,105" fill="#1E293B"/>
  <polygon points="100,6 95,16 105,16" fill="#1E293B"/>
</svg>`,
  },
  {
    id: 'venn-diagram',
    label: 'Venn Şeması (2\'li)',
    category: 'pedagoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 160" width="280" height="160">
  <circle cx="105" cy="80" r="64" fill="#EEF2FF" fill-opacity="0.7" stroke="#4F46E5" stroke-width="3"/>
  <circle cx="175" cy="80" r="64" fill="#ECFDF5" fill-opacity="0.7" stroke="#0D9488" stroke-width="3"/>
</svg>`,
  },
  {
    id: 'timeline-4',
    label: '4 Adımlı Zaman Çizelgesi',
    category: 'pedagoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80" width="360" height="80">
  <line x1="30" y1="40" x2="330" y2="40" stroke="#4F46E5" stroke-width="4" stroke-linecap="round"/>
  <circle cx="50" cy="40" r="14" fill="#EEF2FF" stroke="#4F46E5" stroke-width="3"/>
  <circle cx="136" cy="40" r="14" fill="#ECFDF5" stroke="#0D9488" stroke-width="3"/>
  <circle cx="222" cy="40" r="14" fill="#FFFBEB" stroke="#F59E0B" stroke-width="3"/>
  <circle cx="308" cy="40" r="14" fill="#FFE4E6" stroke="#E11D48" stroke-width="3"/>
</svg>`,
  },
  {
    id: 'star-reward',
    label: 'Altın Yıldız Ödül',
    category: 'pedagoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <polygon points="60,10 74,42 108,45 82,68 90,102 60,84 30,102 38,68 12,45 46,42" fill="#FDE68A" stroke="#D97706" stroke-width="3.5" stroke-linejoin="round"/>
</svg>`,
  },
  {
    id: 'sketch-banner',
    label: 'El Çizimi Başlık Şeridi',
    category: 'genel',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 76" width="340" height="76">
  <path d="M14 16 Q170 8 326 15 L322 60 Q168 68 12 61 Z" fill="#EEF2FF" stroke="#4F46E5" stroke-width="3" stroke-linejoin="round"/>
  <path d="M18 20 Q170 13 320 19 L317 56 Q170 63 17 57 Z" fill="none" stroke="#818CF8" stroke-width="1.2" stroke-dasharray="6 4"/>
</svg>`,
  },
  {
    id: 'sketch-divider',
    label: 'El Çizimi Bölüm Ayırıcı',
    category: 'genel',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 28" width="420" height="28">
  <path d="M8 15 Q70 7 132 15 T256 15 T380 15 L412 14" fill="none" stroke="#4F46E5" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="210" cy="14" r="5" fill="#F59E0B" stroke="#1E293B" stroke-width="1.8"/>
</svg>`,
  },
  {
    id: 'sketch-note-card',
    label: 'El Çizimi Not Kartı',
    category: 'pedagoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <path d="M12 18 Q120 11 228 16 L226 144 Q120 151 10 142 Z" fill="#FFFBEB" stroke="#D97706" stroke-width="2.8" stroke-linejoin="round"/>
  <rect x="92" y="4" width="56" height="18" rx="4" fill="#FDE68A" fill-opacity="0.85" stroke="#B45309" stroke-width="1.5"/>
</svg>`,
  },
  {
    id: 'exit-ticket',
    label: 'Çıkış Bileti Kutusu',
    category: 'pedagoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120" width="300" height="120">
  <rect x="8" y="8" width="284" height="104" rx="14" fill="#F8FAFC" stroke="#0D9488" stroke-width="2.5" stroke-dasharray="8 5"/>
  <line x1="28" y1="52" x2="272" y2="52" stroke="#CBD5E1" stroke-width="1.5"/>
  <line x1="28" y1="84" x2="272" y2="84" stroke="#CBD5E1" stroke-width="1.5"/>
</svg>`,
  },
];
