import React, { useCallback, useState } from 'react';
import { ArrowLeft, Sparkles, FileText, Layout, Printer } from 'lucide-react';
import { useActivityStudioStore } from '../../store/useActivityStudioStore';
import { generateActivityStudio } from '../../services/activityStudioService';
import type { ContentBlock, StudioGoalConfig } from '../../types/activityStudio';
import { TiptapBlockEditor } from './TiptapBlockEditor';
import { FabricA4Canvas } from './FabricA4Canvas';
import { PagedA4Preview } from './PagedA4Preview';

interface ActivityStudioProps {
  onBack?: () => void;
}

const DEFAULT_GOAL: StudioGoalConfig = {
  ageGroup: '8-10',
  profile: 'dyslexia',
  difficulty: 'Orta',
  internalLevel: 5,
  activityType: 'WORD_SEARCH',
  topic: 'Güneş Sistemi',
  targetSkills: ['GEZEGEN', 'YILDIZ', 'DÜNYA', 'UZAY'],
  gradeLevel: 4,
  duration: 15,
  format: 'yuz-yuze',
  participantRange: { min: 1, max: 1 },
};

export const ActivityStudio: React.FC<ActivityStudioProps> = ({ onBack }) => {
  const {
    currentStep,
    setStep,
    content,
    setContent,
    pedagogicalNote,
    setPedagogicalNote,
    isGenerating,
    setGenerating,
    error,
    setError,
  } = useActivityStudioStore();

  const safeBlocks = content ?? [];
  const [topic, setTopic] = useState(DEFAULT_GOAL.topic);
  const [activityType, setActivityType] = useState<string>('WORD_SEARCH');
  const [internalLevel, setInternalLevel] = useState<StudioGoalConfig['internalLevel']>(5);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const goal: StudioGoalConfig = {
        ...DEFAULT_GOAL,
        topic,
        activityType,
        internalLevel,
      };
      const result = await generateActivityStudio(goal);
      const blocks = (result.agentOutputs.content?.data?.blocks as ContentBlock[]) ?? [];
      setContent(blocks);
      setPedagogicalNote(result.agentOutputs.content?.pedagogicalNote ?? '');
      setStep('content');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Etkinlik üretilirken bir hata oluştu.');
    } finally {
      setGenerating(false);
    }
  };

  const handleBlockTextChange = useCallback(
    (id: string, nextText: string) => {
      setContent(
        safeBlocks.map((b) => (b.id === id ? { ...b, content: nextText } : b))
      );
    },
    [safeBlocks, setContent]
  );

  const handleBlockMove = useCallback(
    (id: string, x: number, y: number, width: number, height: number) => {
      setContent(
        safeBlocks.map((b) => (b.id === id ? { ...b, x, y, width, height } : b))
      );
    },
    [safeBlocks, setContent]
  );

  return (
    <div className="flex h-full flex-col bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Geri Dön
            </button>
          )}
          <h1 className="text-lg font-bold tracking-tight" style={{ fontFamily: 'Lexend, sans-serif' }}>
            Ultra Etkinlik Stüdyosu
          </h1>
        </div>

        <nav className="flex items-center gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setStep('goal')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
              currentStep === 'goal' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> 1. Hedef
          </button>
          <button
            type="button"
            onClick={() => setStep('content')}
            disabled={safeBlocks.length === 0}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 disabled:opacity-40 ${
              currentStep === 'content' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <FileText className="h-3.5 w-3.5" /> 2. İçerik (Tiptap)
          </button>
          <button
            type="button"
            onClick={() => setStep('customize')}
            disabled={safeBlocks.length === 0}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 disabled:opacity-40 ${
              currentStep === 'customize' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Layout className="h-3.5 w-3.5" /> 3. A4 Yerleşim (Fabric)
          </button>
          <button
            type="button"
            onClick={() => setStep('preview')}
            disabled={safeBlocks.length === 0}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 disabled:opacity-40 ${
              currentStep === 'preview' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Printer className="h-3.5 w-3.5" /> 4. A4 Önizleme & PDF
          </button>
        </nav>
      </header>

      <main className="flex-1 overflow-y-auto p-6">
        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {currentStep === 'goal' && (
          <div className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Etkinlik Konusu
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                placeholder="Örn: Güneş Sistemi, Kesirler, Ünlü Uyumu"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Etkinlik Motoru
                </label>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                >
                  <option value="WORD_SEARCH">Kelime Avı (Disleksi Dostu)</option>
                  <option value="SUDOKU">Sudoku (ZPD Seviyeli)</option>
                  <option value="MAZE">Labirent (Görsel Tarama)</option>
                  <option value="SYLLABLE_SPLIT">Türkçe Heceleme (Hypher)</option>
                  <option value="MATH_EXERCISE">Matematik Alıştırması (MathJS)</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  ZPD Zorluk Seviyesi (1–10)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={internalLevel}
                  onChange={(e) =>
                    setInternalLevel(
                      Math.max(1, Math.min(10, Number(e.target.value))) as StudioGoalConfig['internalLevel']
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !topic.trim()}
              className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isGenerating ? 'Ajanlar ve Motorlar Çalışıyor...' : 'Etkinliği Üret'}
            </button>
          </div>
        )}

        {currentStep === 'content' && (
          <div className="mx-auto max-w-3xl space-y-4">
            {safeBlocks.map((block) => (
              <div key={block.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {block.type}
                </div>
                <TiptapBlockEditor
                  initialContent={typeof block.content === 'string' ? block.content : ''}
                  onChange={(nextText) => handleBlockTextChange(block.id, nextText)}
                />
              </div>
            ))}
          </div>
        )}

        {currentStep === 'customize' && (
          <FabricA4Canvas blocks={safeBlocks} onBlockMove={handleBlockMove} />
        )}

        {(currentStep === 'preview' || currentStep === 'approval') && (
          <PagedA4Preview
            title={topic}
            blocks={safeBlocks}
            pedagogicalNote={pedagogicalNote}
          />
        )}
      </main>
    </div>
  );
};

export default ActivityStudio;
