import React from 'react';
import {
  InfographicMindMapPayload,
  MindMapBranch,
} from '../../../services/offlineGenerators/infographicMindMap';

interface InfographicMindMapSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    infographicMindMapData?: InfographicMindMapPayload;
  };
}

const BranchCard: React.FC<{ branch: MindMapBranch; side: 'left' | 'right' }> = ({ branch, side }) => (
  <div
    className="rounded-2xl border-2 p-2.5 shadow-sm flex flex-col gap-1.5 relative"
    style={{
      borderColor: branch.color,
      backgroundColor: branch.softBg,
      textAlign: side === 'left' ? 'left' : 'left',
    }}
  >
    <div className="flex items-center gap-2 pb-1 border-b" style={{ borderColor: `${branch.color}40` }}>
      <span
        className="w-6 h-6 rounded-lg text-white text-xs font-black flex items-center justify-center shrink-0"
        style={{ backgroundColor: branch.color }}
      >
        {branch.id}
      </span>
      <span className="text-sm leading-none">{branch.icon}</span>
      <span className="text-xs font-extrabold tracking-tight text-slate-900 leading-tight">
        {branch.title}
      </span>
    </div>

    <div className="space-y-2 pt-0.5">
      {branch.items.map((item, i) => (
        <div key={i} className="flex items-start gap-1.5 text-[11px]">
          <span className="font-black mt-0.5 shrink-0" style={{ color: branch.color }}>
            •
          </span>
          {item.isBlank || !item.text ? (
            <div className="flex-1 border-b border-dashed border-slate-400 h-4 mt-0.5" />
          ) : (
            <span className="font-semibold text-slate-800 leading-snug">{item.text}</span>
          )}
        </div>
      ))}
    </div>
  </div>
);

export const InfographicMindMapSheet: React.FC<InfographicMindMapSheetProps> = ({ data }) => {
  const payload = data.infographicMindMapData;
  if (!payload || !payload.branches?.length) return null;

  const isMinimal = payload.layoutStyle === 'minimal';
  const half = Math.ceil(payload.branches.length / 2);
  const leftBranches = payload.branches.slice(0, half);
  const rightBranches = payload.branches.slice(half);

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${
          isMinimal ? 'border-slate-900 bg-slate-50' : 'border-emerald-700 bg-emerald-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#047857' }}
            >
              {payload.centralIcon}
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || `Zihin Haritası: ${payload.centralTopic}`}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#047857' }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.branchCount} Dal · {payload.workMode === 'filled' ? 'Örnek' : payload.workMode === 'blank' ? 'Boş' : 'İpuçlu'}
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

      {/* Radyal Zihin Haritası Alanı */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 break-inside-avoid shadow-sm">
        <div className="grid grid-cols-[1fr_148px_1fr] gap-2 items-center relative">
          {/* Sol Dallar */}
          <div className="space-y-3">
            {leftBranches.map((branch) => (
              <BranchCard key={branch.id} branch={branch} side="left" />
            ))}
          </div>

          {/* Orta Hub & Bağlantı Çizgileri */}
          <div className="flex flex-col items-center justify-center relative py-4">
            <svg
              viewBox="0 0 140 300"
              className="w-full h-full absolute inset-0 pointer-events-none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {leftBranches.map((b, i) => {
                const y = ((i + 0.5) / leftBranches.length) * 300;
                return (
                  <path
                    key={`lc-${b.id}`}
                    d={`M 70 150 C 32 150, 32 ${y}, 0 ${y}`}
                    fill="none"
                    stroke={b.color}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                );
              })}
              {rightBranches.map((b, i) => {
                const y = ((i + 0.5) / rightBranches.length) * 300;
                return (
                  <path
                    key={`rc-${b.id}`}
                    d={`M 70 150 C 108 150, 108 ${y}, 140 ${y}`}
                    fill="none"
                    stroke={b.color}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>

            <div
              className="relative z-10 w-32 h-32 rounded-full border-4 flex flex-col items-center justify-center text-center p-2 shadow-md bg-white"
              style={{ borderColor: isMinimal ? '#0F172A' : '#047857' }}
            >
              <span className="text-2xl leading-none mb-1">{payload.centralIcon}</span>
              <span className="text-[11px] font-black uppercase tracking-tight text-slate-900 leading-tight">
                {payload.centralTopic}
              </span>
              <span className="text-[8px] font-bold uppercase tracking-widest text-slate-500 mt-1">
                Ana Konu
              </span>
            </div>
          </div>

          {/* Sağ Dallar */}
          <div className="space-y-3">
            {rightBranches.map((branch) => (
              <BranchCard key={branch.id} branch={branch} side="right" />
            ))}
          </div>
        </div>
      </div>

      {/* Ana Fikir / Özet Kutusu */}
      {payload.includeSummaryBox && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            📝 Bu Zihin Haritasından Öğrendiğim En Önemli 2 Bilgi:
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
            <span className="font-bold text-slate-800">Zihin haritası konuyu hatırlamama yardımcı oldu mu?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Yardımcı Oldu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Biraz Yardımcı Oldu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Tekrar Bakacağım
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
