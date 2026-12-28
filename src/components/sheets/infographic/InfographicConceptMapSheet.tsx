import React from 'react';

export interface ConceptMapSheetNode {
  id: string;
  label: string;
  parentId?: string;
  level: number;
  isMissing?: boolean;
  isEmpty?: boolean;
  displayLabel?: string;
}

export interface ConceptMapSheetPayload {
  topic: string;
  layoutStyle?: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  workMode?: 'guided' | 'blank' | 'filled';
  nodes: ConceptMapSheetNode[];
  edges?: Array<{ from: string; to: string }>;
  wordBank?: string[];
  includeWordBank?: boolean;
  includeSummaryBox?: boolean;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
  answerKey?: Array<{ label: string; missing: boolean }>;
}

interface InfographicConceptMapSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    settings?: Record<string, unknown>;
    conceptMapData?: ConceptMapSheetPayload;
    content?: { topic?: string; nodes?: ConceptMapSheetNode[]; wordBank?: string[] };
  };
}

const PALETTE: Record<string, { accent: string; soft: string; border: string; label: string }> = {
  contrast: { accent: '#0369A1', soft: '#E0F2FE', border: '#0369A1', label: '#0C4A6E' },
  'dyslexic-high-contrast': { accent: '#0369A1', soft: '#E0F2FE', border: '#0369A1', label: '#0C4A6E' },
  modern: { accent: '#4F46E5', soft: '#EEF2FF', border: '#6366F1', label: '#312E81' },
  minimal: { accent: '#111827', soft: '#F8FAFC', border: '#111827', label: '#111827' },
};

export const InfographicConceptMapSheet: React.FC<InfographicConceptMapSheetProps> = ({ data }) => {
  const payload: ConceptMapSheetPayload | undefined =
    data.conceptMapData ||
    (data.content
      ? {
          topic: data.content.topic || 'Kavram Haritası',
          nodes: data.content.nodes || [],
          wordBank: data.content.wordBank || [],
          includeWordBank: true,
          includeSummaryBox: true,
          includeSelfEval: true,
        }
      : undefined);

  if (!payload || !Array.isArray(payload.nodes) || payload.nodes.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">
        Kavram haritası verisi hazırlanamadı.
      </div>
    );
  }

  const style = PALETTE[payload.layoutStyle || 'dyslexic-high-contrast'] || PALETTE.contrast;
  const root = payload.nodes.find((n) => n.level === 0) || payload.nodes[0];
  const branches = payload.nodes.filter((n) => n.level === 1);
  const leavesOf = (branchId: string) =>
    payload.nodes.filter((n) => n.level >= 2 && n.parentId === branchId);
  const workMode = payload.workMode || 'guided';
  const workModeLabel =
    workMode === 'filled' ? 'Örnek Çözümlü' : workMode === 'blank' ? 'Boş Şablon' : 'İpuçlu';

  const nodeLabel = (node: ConceptMapSheetNode) =>
    node.isMissing || node.isEmpty ? '' : node.displayLabel || node.label;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık */}
      <div
        className="rounded-2xl border-2 p-4 break-inside-avoid"
        style={{ borderColor: style.border, backgroundColor: style.soft }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0"
              style={{ backgroundColor: style.accent }}
            >
              🗺️
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || `Kavram Haritası: ${payload.topic}`}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: style.accent }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.nodes.length} Düğüm · {workModeLabel}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-slate-300/70 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
            </div>
          ))}
        </div>
      </div>

      {/* Kavram Haritası */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 break-inside-avoid shadow-sm">
        <div className="flex justify-center">
          <div
            className="px-6 py-2.5 rounded-full text-white font-extrabold text-sm shadow-sm"
            style={{ backgroundColor: style.accent }}
          >
            {nodeLabel(root) || root.label}
          </div>
        </div>
        <div className="flex justify-center">
          <div className="w-0.5 h-5" style={{ backgroundColor: style.border }} />
        </div>
        <div
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(branches.length, 1), 4)}, minmax(0, 1fr))` }}
        >
          {branches.map((branch) => {
            const leaves = leavesOf(branch.id);
            const branchText = nodeLabel(branch);
            return (
              <div key={branch.id} className="flex flex-col items-center gap-2">
                <div
                  className="w-full min-h-[42px] rounded-xl border-2 px-2 py-1.5 flex items-center justify-center text-center text-[11px] font-extrabold"
                  style={{
                    borderColor: style.border,
                    backgroundColor: branchText ? style.soft : '#FFFFFF',
                    color: style.label,
                    borderStyle: branchText ? 'solid' : 'dashed',
                  }}
                >
                  {branchText || '________'}
                </div>
                {leaves.map((leaf) => {
                  const leafText = nodeLabel(leaf);
                  return (
                    <div key={leaf.id} className="w-full flex flex-col items-center">
                      <div className="w-0.5 h-3" style={{ backgroundColor: style.border }} />
                      <div
                        className="w-full min-h-[34px] rounded-lg border px-2 py-1 flex items-center justify-center text-center text-[10px] font-semibold"
                        style={{
                          borderColor: style.border,
                          backgroundColor: leafText ? '#FFFFFF' : '#FFFBEB',
                          color: style.label,
                          borderStyle: leafText ? 'solid' : 'dashed',
                        }}
                      >
                        {leafText || '__________'}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Kavram Havuzu */}
      {payload.includeWordBank !== false && (payload.wordBank?.length || 0) > 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50 p-3 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 mb-2">
            🧩 Kavram Havuzu
          </div>
          <div className="flex flex-wrap gap-2">
            {(payload.wordBank || []).map((word, index) => (
              <span
                key={`${word}-${index}`}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-800"
              >
                {word}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Özet */}
      {payload.includeSummaryBox !== false && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-white p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            📝 Kendi Cümlelerimle Özet
          </div>
          <div className="border-b border-slate-300" />
          <div className="border-b border-slate-300" />
        </div>
      )}

      {/* Cevap Anahtarı */}
      {payload.showAnswerKey && payload.answerKey && payload.answerKey.length > 0 && (
        <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-700 break-inside-avoid">
          <strong className="font-bold text-slate-900">Cevap Anahtarı:</strong>{' '}
          {payload.answerKey.map((a) => `${a.label}${a.missing ? ' (boş)' : ''}`).join(' · ')}
        </div>
      )}

      {/* Öz Değerlendirme + Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval !== false && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Haritayı tamamlarken nasıldım?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span>😊 Çok Kolay</span>
              <span>😐 İpuçlarıyla Yaptım</span>
              <span>💪 Zorlandım ama Başardım</span>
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

export default InfographicConceptMapSheet;
