import React from 'react';
import { InfographicVennPayload } from '../../../services/offlineGenerators/infographicVenn';

interface InfographicVennSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    infographicVennData?: InfographicVennPayload;
  };
}

export const InfographicVennSheet: React.FC<InfographicVennSheetProps> = ({ data }) => {
  const payload = data.infographicVennData;
  if (!payload) return null;

  const isMinimal = payload.layoutStyle === 'minimal';
  const accentA = isMinimal ? '#0F172A' : '#0284C7';
  const accentB = isMinimal ? '#334155' : '#D97706';
  const fillA = isMinimal ? '#F1F5F9' : '#E0F2FE';
  const fillB = isMinimal ? '#E2E8F0' : '#FEF3C7';
  const lineCount = Math.max(4, Math.max(payload.onlyA.length, payload.onlyB.length, payload.both.length));

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${
          isMinimal ? 'border-slate-900 bg-slate-50' : 'border-cyan-700 bg-cyan-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#0E7490' }}
            >
              ◎
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || `Venn Şeması: ${payload.labelA} & ${payload.labelB}`}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#0E7490' }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.workMode === 'filled' ? 'Örnek Çözüm' : payload.workMode === 'sort-bank' ? 'Kelime Bankalı' : 'Boş Şablon'}
            </span>
          </div>
        </div>

        {/* Öğrenci Bilgi Şeridi */}
        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-300/70 text-[11px] text-slate-700">
          <div className="flex items-end gap-1.5">
            <span className="font-bold whitespace-nowrap">Ad Soyad:</span>
            <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
          </div>
          <div className="flex items-end gap-1.5">
            <span className="font-bold whitespace-nowrap">Sınıf:</span>
            <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
          </div>
          <div className="flex items-end gap-1.5">
            <span className="font-bold whitespace-nowrap">Tarih:</span>
            <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
          </div>
        </div>
      </div>

      {/* Kelime Bankası Kartları */}
      {payload.includeWordBank && payload.wordBank.length > 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-2 break-inside-avoid">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center justify-between">
            <span>🗂️ Özellik / Kelime Bankası (Yerleştirdiğinin kutusunu işaretle)</span>
            <span className="text-slate-500">{payload.wordBank.length} Kart</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {payload.wordBank.map((word, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-bold text-slate-800 shadow-sm"
              >
                <span className="w-3 h-3 rounded-sm border border-slate-400 bg-slate-50 inline-block shrink-0" />
                <span>{word}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Büyük Venn Diyagramı (SVG + Yazma Bölgeleri) */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 break-inside-avoid shadow-sm">
        <div className="relative flex justify-center">
          <svg
            viewBox="0 0 720 330"
            className="w-full max-w-[700px] h-auto"
            role="img"
            aria-label={`${payload.labelA} ve ${payload.labelB} Venn Şeması`}
          >
            {/* Sol Daire (A) */}
            <circle cx="255" cy="175" r="145" fill={fillA} fillOpacity="0.62" stroke={accentA} strokeWidth="3.5" />
            {/* Sağ Daire (B) */}
            <circle cx="465" cy="175" r="145" fill={fillB} fillOpacity="0.62" stroke={accentB} strokeWidth="3.5" />

            {/* Kesişim Vurgu Etiketi */}
            <rect x="318" y="42" width="84" height="24" rx="12" fill="#0F172A" />
            <text x="360" y="58" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
              ORTAK
            </text>

            {/* Başlık A */}
            <text x="195" y="24" textAnchor="middle" fill={accentA} fontSize="16" fontWeight="900">
              {payload.iconA} {payload.labelA.toUpperCase()}
            </text>
            {/* Başlık B */}
            <text x="525" y="24" textAnchor="middle" fill={accentB} fontSize="16" fontWeight="900">
              {payload.iconB} {payload.labelB.toUpperCase()}
            </text>

            {/* Bölge Alt Etiketleri */}
            <text x="195" y="96" textAnchor="middle" fill={accentA} fontSize="10" fontWeight="700">
              Sadece {payload.labelA}
            </text>
            <text x="525" y="96" textAnchor="middle" fill={accentB} fontSize="10" fontWeight="700">
              Sadece {payload.labelB}
            </text>

            {/* Yazı / İçerik: Sadece A */}
            {payload.workMode === 'filled'
              ? payload.onlyA.map((item, i) => (
                  <text key={`a-${i}`} x="195" y={132 + i * 32} textAnchor="middle" fill="#0F172A" fontSize="11.5" fontWeight="600">
                    • {item}
                  </text>
                ))
              : Array.from({ length: lineCount }, (_, i) => (
                  <line
                    key={`la-${i}`}
                    x1="130"
                    y1={132 + i * 34}
                    x2="290"
                    y2={132 + i * 34}
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                ))}

            {/* Yazı / İçerik: Ortak */}
            {payload.workMode === 'filled'
              ? payload.both.map((item, i) => (
                  <text key={`ab-${i}`} x="360" y={138 + i * 30} textAnchor="middle" fill="#0F172A" fontSize="10.5" fontWeight="700">
                    ★ {item}
                  </text>
                ))
              : Array.from({ length: lineCount }, (_, i) => (
                  <line
                    key={`lab-${i}`}
                    x1="318"
                    y1={132 + i * 34}
                    x2="402"
                    y2={132 + i * 34}
                    stroke="#64748B"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                ))}

            {/* Yazı / İçerik: Sadece B */}
            {payload.workMode === 'filled'
              ? payload.onlyB.map((item, i) => (
                  <text key={`b-${i}`} x="525" y={132 + i * 32} textAnchor="middle" fill="#0F172A" fontSize="11.5" fontWeight="600">
                    • {item}
                  </text>
                ))
              : Array.from({ length: lineCount }, (_, i) => (
                  <line
                    key={`lb-${i}`}
                    x1="430"
                    y1={132 + i * 34}
                    x2="590"
                    y2={132 + i * 34}
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                ))}
          </svg>
        </div>

        {/* Geniş Yazma Listesi (Bölge Bazlı Ergonomik Alan) */}
        {payload.workMode !== 'filled' && (
          <div className="grid grid-cols-3 gap-2.5 mt-3 pt-3 border-t border-slate-200">
            {[
              { title: `Sadece ${payload.labelA}`, border: 'border-sky-300 bg-sky-50/40', color: 'text-sky-900' },
              { title: 'Ortak Özellikler', border: 'border-emerald-300 bg-emerald-50/40', color: 'text-emerald-900' },
              { title: `Sadece ${payload.labelB}`, border: 'border-amber-300 bg-amber-50/40', color: 'text-amber-900' },
            ].map((zone) => (
              <div key={zone.title} className={`rounded-xl border p-2.5 space-y-2.5 ${zone.border}`}>
                <div className={`text-[10px] font-extrabold uppercase tracking-wider text-center ${zone.color}`}>
                  {zone.title}
                </div>
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="border-b border-dashed border-slate-400 h-4" />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Özet Kutusu */}
      {payload.includeSummaryBox && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            📝 Ortak Özellikleri Kullanarak 1–2 Cümle Yaz ({payload.labelA} & {payload.labelB}):
          </div>
          <div className="space-y-4 pt-1">
            <div className="border-b border-slate-300" />
            <div className="border-b border-slate-300" />
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Özellikleri doğru kümeye yerleştirebildim mi?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Hepsini Buldum
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Çoğunu Buldum
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Kontrol Ettim
              </span>
            </div>
          </div>
        )}

        {data.pedagogicalNote && (
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
            <strong className="font-bold text-slate-900">Öğretmen Notu:</strong> {data.pedagogicalNote}
          </div>
        )}
      </div>
    </div>
  );
};
