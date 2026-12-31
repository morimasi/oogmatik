import React, { useEffect, useCallback } from 'react';
import { MainSettingsPanel } from './components/MainSettingsPanel';
import { TemplateMenu } from './components/TemplateMenu';
import { ConfiguratorCascade } from './components/ConfiguratorCascade';
import { A4PreviewPanel } from './components/A4PreviewPanel';
import { useSuperStudioStore } from '../../store/useSuperStudioStore';
import { useToastStore } from '../../store/useToastStore';
import { generateSuperStudioContent } from '../../services/generators/superStudioGenerator';
import { AppError } from '../../utils/AppError';

import { logError } from '../../utils/logger.js';

interface SuperStudioProps {
  onBack?: () => void;
}

const WIZARD_STEPS = [
  { key: 'settings' as const, label: 'Amaç', icon: 'fa-bullseye' },
  { key: 'templates' as const, label: 'Şablonlar', icon: 'fa-layer-group' },
  { key: 'preview' as const, label: 'Önizleme', icon: 'fa-eye' },
];

export const SuperStudio: React.FC<SuperStudioProps> = ({ onBack }) => {
  const {
    isGenerating,
    selectedTemplates,
    templateSettings,
    grade,
    topic,
    difficulty,
    studentId,
    generationMode,
    generationParams,
    generatedContents,
    generationProgress,
    generationStep,
    generationHistory: _generationHistory,
    wizardStep,
    addGeneratedContent,
    clearGeneratedContents,
    setIsGenerating,
    setGenerationProgress,
    setGenerationStep,
    setCurrentTemplate,
    setWizardStep,
    goNextWizardStep,
    goPrevWizardStep,
    addToHistory,
  } = useSuperStudioStore();
  const { show: addToast } = useToastStore();

  const handleGenerate = useCallback(async () => {
    if (selectedTemplates.length === 0) {
      addToast('Lütfen sol panelden en az bir şablon seçin.', 'warning');
      return;
    }
    if (!grade) {
      addToast('Lütfen sınıf seviyesi seçin.', 'warning');
      return;
    }

    setIsGenerating(true);
    clearGeneratedContents();
    setGenerationProgress(0);
    setGenerationStep('prompt');

    try {
      const total = selectedTemplates.length;
      let producedCount = 0;

      for (let i = 0; i < total; i++) {
        const tpl = selectedTemplates[i];
        setCurrentTemplate(tpl);
        setGenerationStep('api');
        setGenerationProgress(Math.round(((i) / total) * 70));

        // Store'daki üretim modu + AI parametreleri generator'e aktarılır.
        // fast → çevrimdışı motora (superOfflineEngine), ai → Gemini 2.5 Flash'a yönlenir.
        const results = await generateSuperStudioContent({
          templates: [tpl],
          settings: templateSettings,
          mode: generationMode,
          grade,
          topic: topic || 'Genel',
          difficulty,
          studentId: studentId || null,
          temperature: generationParams.temperature,
          topP: generationParams.topP,
          thinkingBudget: generationParams.thinkingBudget,
        });

        setGenerationStep('processing');
        setGenerationProgress(Math.round(((i + 0.5) / total) * 90));

        // Boş / içeriksiz sayfalar preview'a düşmez (boş-sayfa koruması)
        const validResults = results.filter((content) =>
          content.pages?.some((p) =>
            typeof p.content === 'string' && p.content.trim().length > 0
          ) ?? false
        );

        validResults.forEach((content) => {
          producedCount += 1;
          addGeneratedContent(content);
          addToHistory({
            id: content.id,
            templateId: tpl,
            prompt: topic || 'Genel',
            temperature: generationParams.temperature,
            topP: generationParams.topP,
            thinkingBudget: generationParams.thinkingBudget,
            difficulty,
            grade,
            topic,
            createdAt: Date.now(),
            output: content,
          });
        });

        setGenerationStep('saving');
      }

      setGenerationStep('done');
      setGenerationProgress(100);

      // Üretim başarısız/boş dönerse preview adımına geçilmez — kullanıcı takılı kalmaz
      if (producedCount === 0) {
        addToast('Üretim tamamlandı ancak gösterilecek içerik oluşmadı. Ayarları kontrol edip tekrar deneyin.', 'error');
        setGenerationStep('idle');
        setGenerationProgress(0);
        return;
      }

      setWizardStep('preview');
      addToast(`${producedCount} sayfa başarıyla üretildi!`, 'success');
    } catch (error: unknown) {
      logError(error instanceof Error ? error : String(error));
      const userMessage = error instanceof AppError
        ? error.userMessage
        : 'AI üretim başarısız. Tekrar deneyin.';
      addToast(userMessage, 'error');
      setGenerationStep('idle');
      setGenerationProgress(0);
    } finally {
      setIsGenerating(false);
    }
  }, [selectedTemplates, templateSettings, grade, topic, difficulty, studentId, generationMode, generationParams, addToast, setIsGenerating, clearGeneratedContents, addGeneratedContent, setGenerationProgress, setGenerationStep, setCurrentTemplate, addToHistory, setWizardStep]);

  // Keyboard shortcuts - motor.md Faz 3.2
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleGenerate();
      }
      if (e.key === 'Escape' && isGenerating) {
        setIsGenerating(false);
        setGenerationStep('idle');
        setGenerationProgress(0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleGenerate, isGenerating, setIsGenerating, setGenerationStep, setGenerationProgress]);

  const progressSteps = [
    { key: 'idle', label: 'Hazır', icon: 'fa-circle' },
    { key: 'prompt', label: 'Prompt', icon: 'fa-file-lines' },
    { key: 'api', label: 'API', icon: 'fa-cloud' },
    { key: 'processing', label: 'İşleme', icon: 'fa-gear' },
    { key: 'saving', label: 'Kaydetme', icon: 'fa-floppy-disk' },
    { key: 'done', label: 'Tamam', icon: 'fa-check' },
  ] as const;

  return (
    <div className="flex h-full w-full bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-hidden font-lexend">
      {/* Sol Panel: Ayarlar ve Düzenleme */}
      <div className="w-[450px] flex-shrink-0 flex flex-col border-r border-[var(--border-color)] bg-[var(--bg-paper)] shadow-xl relative z-10">
        <div className="p-5 border-b border-[var(--border-color)] bg-[var(--bg-paper)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                onClick={onBack}
                className="w-10 h-10 rounded-xl flex items-center justify-center transition-all border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-accent shadow-sm shrink-0"
                title="Geri Dön"
              >
                <i className="fa-solid fa-arrow-left text-sm"></i>
              </button>
            )}
            <div>
              <h1 className="text-xl font-black italic uppercase tracking-tighter text-[var(--accent-color)] leading-none">
                Super Türkçe Stüdyosu
              </h1>
              <p className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mt-1">
                MEB 2024-2025 · Premium Anlama Merkezi
              </p>
            </div>
          </div>
          {/* Klavye kısayol ipucu */}
          <div className="hidden sm:flex flex-col items-end gap-1 text-[9px] text-[var(--text-muted)]">
            <span className="bg-[var(--bg-secondary)] px-1.5 py-0.5 rounded border border-[var(--border-color)] font-mono">Ctrl+Enter</span>
          </div>
        </div>

        {/* Wizard Step Indicator */}
        <div className="flex border-b border-[var(--border-color)] bg-[var(--bg-primary)]/50">
          {WIZARD_STEPS.map((step, idx) => {
            const stepKeys = WIZARD_STEPS.map(s => s.key);
            const currentIdx = stepKeys.indexOf(wizardStep);
            const isActive = step.key === wizardStep;
            const isDone = idx < currentIdx;
            return (
              <button
                key={step.key}
                onClick={() => {
                  if (isGenerating) return;
                  if (idx > currentIdx + 1) return;
                  // Boş-sayfa koruması: içerik yokken preview adımına geçilemez
                  if (step.key === 'preview' && generatedContents.length === 0) {
                    addToast('Önce şablonları üretmelisiniz. Önizlenecek içerik yok.', 'warning');
                    return;
                  }
                  setWizardStep(step.key);
                }}
                disabled={isGenerating}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-[10px] font-bold uppercase tracking-wider transition-all ${
                  isDone
                    ? 'text-emerald-400 bg-emerald-900/10'
                    : isActive
                      ? 'text-teal-300 bg-teal-900/10 border-b-2 border-teal-400'
                      : 'text-slate-600 hover:text-slate-400'
                }`}
              >
                <i className={`fa-solid ${step.icon} ${isActive ? 'fa-beat' : ''}`}></i>
                <span>{step.label}</span>
                {isDone && <i className="fa-solid fa-check text-[8px] ml-0.5"></i>}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto w-full custom-scrollbar">
          <div className="p-4 space-y-8 pb-8">
            {/* Generation Progress Bar - motor.md Faz 1.3 */}
            {isGenerating && (
              <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-notch fa-spin text-teal-400"></i>
                    <span className="text-sm font-bold text-[var(--text-primary)]">Üretiliyor...</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-teal-400">{generationProgress}%</span>
                </div>

                {/* Progress bar */}
                <div className="h-2 bg-[var(--bg-paper)] rounded-full overflow-hidden border border-[var(--border-color)]">
                  <div
                    className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${generationProgress}%` }}
                  />
                </div>

                {/* Step indicator */}
                <div className="flex justify-between text-[10px]">
                  {progressSteps.map((step) => {
                    const stepIndex = progressSteps.findIndex(s => s.key === step.key);
                    const currentIndex = progressSteps.findIndex(s => s.key === generationStep);
                    const isActive = stepIndex === currentIndex;
                    const isDone = stepIndex < currentIndex;
                    return (
                      <div
                        key={step.key}
                        className={`flex flex-col items-center gap-1 transition-colors ${
                          isDone ? 'text-emerald-400 font-bold' : isActive ? 'text-teal-400 font-black' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        <i className={`fa-solid ${step.icon} text-xs`}></i>
                        <span>{step.label}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Cancel button */}
                <button
                  onClick={() => {
                    setIsGenerating(false);
                    setGenerationStep('idle');
                    setGenerationProgress(0);
                  }}
                  className="w-full py-1.5 text-xs text-red-400 hover:text-red-300 border border-red-500/30 rounded-xl hover:bg-red-500/10 transition-colors font-bold"
                >
                  <i className="fa-solid fa-ban mr-1"></i>
                  İptal
                </button>
              </div>
            )}

            {/* Adım 1: Amaç Ayarları */}
            {wizardStep === 'settings' && (
              <MainSettingsPanel />
            )}

            {/* Adım 1 → 2 geçiş butonu */}
            {wizardStep === 'settings' && (
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    if (!topic.trim()) {
                      addToast('Lütfen bir konu başlığı girin.', 'warning');
                      return;
                    }
                    goNextWizardStep();
                  }}
                  className="px-6 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-xl text-xs tracking-wider transition-all flex items-center gap-2"
                >
                  <span>Şablon Seçimine Geç</span>
                  <i className="fa-solid fa-arrow-right"></i>
                </button>
              </div>
            )}

            {/* Adım 2: Şablon Seçimi + Ayarlar */}
            {wizardStep === 'templates' && (
              <>
                <TemplateMenu />
                <div className="border-t border-[var(--border-color)] pt-8">
                  <ConfiguratorCascade />
                </div>
              </>
            )}

            {/* Adım 2 navigasyon */}
            {wizardStep === 'templates' && (
              <div className="flex items-center justify-between">
                <button
                  onClick={goPrevWizardStep}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                >
                  <i className="fa-solid fa-arrow-left"></i>
                  <span>Geri</span>
                </button>
                <button
                  onClick={() => {
                    if (selectedTemplates.length === 0) {
                      addToast('En az bir şablon seçmelisiniz.', 'warning');
                      return;
                    }
                    // Boş-sayfa koruması: üretim yapılmadan preview'a geçilemez
                    if (generatedContents.length === 0) {
                      addToast('Önce şablonları üretmelisiniz. Önizlenecek içerik yok.', 'warning');
                      return;
                    }
                    goNextWizardStep();
                  }}
                  className="px-6 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-xl text-xs tracking-wider transition-all flex items-center gap-2"
                >
                  <span>Önizlemeye Geç</span>
                  <i className="fa-solid fa-arrow-right"></i>
                </button>
              </div>
            )}

            {/* Adım 3: Önizleme (sadece navigasyon, A4 sağ panelde) */}
            {wizardStep === 'preview' && (
              <div className="space-y-4">
                <div className="bg-emerald-900/20 border border-emerald-700/40 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <i className="fa-solid fa-check-circle text-emerald-400 text-lg"></i>
                    <div>
                      <p className="text-sm font-bold text-emerald-300">İçerikler Hazır</p>
                      <p className="text-xs text-slate-400">
                        {generatedContents.length} içerik üretildi. Sağ panelde önizleyebilir, kaydedebilir veya yazdırabilirsiniz.
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  onClick={goPrevWizardStep}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                >
                  <i className="fa-solid fa-arrow-left"></i>
                  <span>Ayarlara Dön</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ÜRET BUTONU (Sabit Alt Kısım) — sadece templates adımında */}
        {wizardStep !== 'preview' && (
          <div className="p-6 bg-[var(--bg-paper)] border-t border-[var(--border-color)] shrink-0 shadow-[0_-10px_30px_rgba(0,0,0,0.1)]">
            <button
              onClick={handleGenerate}
              disabled={isGenerating || selectedTemplates.length === 0}
              className={`w-full py-4 bg-[var(--accent-color)] hover:bg-[var(--accent-hover)] text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] transition-all shadow-lg shadow-[var(--accent-muted)] flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${isGenerating ? 'animate-pulse' : ''}`}
            >
              <i
                className={`fa-solid ${isGenerating ? 'fa-circle-notch fa-spin' : 'fa-wand-magic-sparkles'}`}
              ></i>
              {isGenerating ? 'AI İçerik Üretiyor...' : '🚀 AI ile Şablonları Üret'}
            </button>
          </div>
        )}
      </div>

      {/* Sağ Panel: A4 Önizleme ve Operasyonlar */}
      <div className="flex-1 flex flex-col bg-[var(--bg-primary)] relative overflow-hidden">
        <A4PreviewPanel />
      </div>
    </div>
  );
};

export default SuperStudio;
