import React, { useState, useCallback } from 'react';
import { useFascicleStore } from '../../store/useFascicleStore';
import { useFascicleTemplateStore, SavedFascicleTemplate } from '../../store/useFascicleTemplateStore';
import { Eye, Smartphone, Monitor, LayoutTemplate, BookTemplate, Save, Trash2, Droplets, Sparkles } from 'lucide-react';
import { fascicleAIEngine } from '../../services/fascicleAIEngine';
import toast from 'react-hot-toast';
import { WatermarkSettings } from '../../types/fascicle';
import { FascicleCoverPage } from './FascicleCoverPage';
import { FascicleTableOfContentsPage } from './FascicleTableOfContentsPage';
import { FascicleExecutiveSummaryPage } from './FascicleExecutiveSummaryPage';
import { FasciclePageStyleToolbar } from './FasciclePageStyleToolbar';
import { FascicleMultiPageRenderer } from './FascicleMultiPageRenderer';
import { FascicleWatermarkSettingsModal } from './FascicleWatermarkSettingsModal';
import { useStudentStore } from '../../store/useStudentStore';
import { getFasciclePageCount } from '../../utils/fascicleContentNormalizer';
import { v4 as uuidv4 } from 'uuid';

const renderWatermark = (ws: WatermarkSettings) => {
  const opacityVal = Math.max(0.01, (ws.opacity || 5) / 100);
  if (ws.type === 'image') {
    return (
      <div
        className="watermark-container absolute inset-0 flex items-center justify-center pointer-events-none z-[15] overflow-hidden p-12"
        style={{
          transform: `rotate(${ws.rotation || 0}deg)`,
          opacity: opacityVal,
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      >
        <img
          src={ws.imageUrl || "/assets/logo.png"}
          alt="Watermark Logo"
          className="max-w-[70%] max-h-[70%] object-contain"
          style={{
            opacity: opacityVal,
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        />
      </div>
    );
  }
  return (
    <div
      className="watermark-container absolute inset-0 flex items-center justify-center pointer-events-none z-[15] overflow-hidden"
      style={{
        transform: `rotate(${ws.rotation || -45}deg)`,
        opacity: opacityVal,
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
      }}
    >
      <span
        style={{
          fontSize: `${ws.fontSize || 48}px`,
          color: ws.color || '#cbd5e1',
          opacity: opacityVal,
          fontWeight: 800,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          userSelect: 'none',
          fontFamily: 'Lexend, sans-serif',
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      >
        {ws.text}
      </span>
    </div>
  );
};

export const FasciclePreview: React.FC = () => {
  const { items, metadata, setFascicle, executiveSummary, setExecutiveSummary } = useFascicleStore();
  const { templates, saveTemplate, deleteTemplate } = useFascicleTemplateStore();
  const { activeStudent } = useStudentStore();
  const [viewState, setViewState] = useState<'desktop' | 'mobile'>('desktop');
  const [showTemplates, setShowTemplates] = useState(false);
  const [_saving, _setSaving] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [showWatermarkSettings, setShowWatermarkSettings] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Dinamik Toplam Sayfa ve Numaralandırma Hesabı
  const coverSettings = metadata.coverPageSettings || {
    enabled: true,
    title: metadata.title,
    subtitle: 'Kişiselleştirilmiş Öğrenme Materyali',
    themeStyle: 'clouds',
    primaryColor: 'lavender',
    showStudentLine: true,
    schoolName: 'Oogmatik Eğitim Platformu',
    showTableOfContents: true,
    showSummaryPage: true,
  };

  const isCoverActive = coverSettings.enabled !== false;
  const isTocActive = isCoverActive && coverSettings.showTableOfContents !== false;
  const isSummaryActive = isCoverActive && coverSettings.showSummaryPage !== false;

  // Etkinliklerin ÜRETTİĞİ tüm sayfalar sayılır (çok sayfalı etkinlikler eksiksiz basılır)
  const contentPageCounts = items.map(item => getFasciclePageCount(item));
  const totalContentPages = contentPageCounts.reduce((sum, count) => sum + count, 0);
  const grandTotalPages = (isCoverActive ? 1 : 0) + (isTocActive ? 1 : 0) + totalContentPages + (isSummaryActive ? 1 : 0);

  // Akıllı Başlangıç Numarası Hesabı
  let runningPageCounter = (isCoverActive ? 1 : 0) + (isTocActive ? 1 : 0);

  const handleSaveAsTemplate = useCallback(() => {
    if (items.length === 0) {
      toast.error('Kaydedilecek içerik bulunamadı.');
      return;
    }
    const name = templateName.trim() || `${metadata.title || 'Fasikül'} Şablonu`;
    const desc = `${items.length} aktivite, ${grandTotalPages} sayfa`;
    saveTemplate({
      title: name,
      description: desc,
      metadata: { ...metadata },
      items: JSON.parse(JSON.stringify(items)),
      pageCount: grandTotalPages,
      activityCount: items.length,
    });
    toast.success('Fasikül şablon olarak kaydedildi!');
    setShowSaveConfirm(false);
    setTemplateName('');
  }, [items, metadata, saveTemplate, templateName, grandTotalPages]);

  const handleLoadTemplate = useCallback((tpl: SavedFascicleTemplate) => {
    const freshItems = tpl.items.map(item => ({
      ...item,
      id: uuidv4(),
    }));
    setFascicle({
      id: `fascicle-${Date.now()}`,
      createdAt: new Date().toISOString(),
      metadata: tpl.metadata,
      items: freshItems,
      creatorId: '',
      assignedStudentIds: [],
      isDraft: true,
    });
    setShowTemplates(false);
    toast.success(`"${tpl.title}" yüklendi!`);
  }, [setFascicle]);

  // Faz 2 / FEA-4: AI Yönetici Özeti — dinamik üretim ve kalıcı saklama
  const handleGenerateSummary = useCallback(async () => {
    if (items.length === 0) {
      toast.error('Özet oluşturmak için fasikülde en az bir etkinlik olmalı.');
      return;
    }
    setSummaryLoading(true);
    const toastId = toast.loading('AI pedagojik özet yazıyor...');
    try {
      const summary = await fascicleAIEngine.generateExecutiveSummary(metadata, items);
      setExecutiveSummary(summary);
      toast.success('AI yönetici özeti güncellendi.', { id: toastId });
    } catch {
      toast.error('AI özeti üretilemedi; mevcut not korunuyor.', { id: toastId });
    } finally {
      setSummaryLoading(false);
    }
  }, [items, metadata, setExecutiveSummary]);

  const handleDeleteTemplate = useCallback((e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteTemplate(id);
    toast.success('Şablon silindi.');
  }, [deleteTemplate]);

  return (
    <div className="w-full max-w-4xl h-full flex flex-col">
      {/* Word-Style Toolbar & Preview Header */}
      <FasciclePageStyleToolbar />

      {/* Preview Toolbar */}
       <div className="glass-layer-2 flex justify-between items-center px-4 py-3 mb-6 rounded-[var(--radius-premium)] no-print relative z-20">
         <div className="flex items-center text-[var(--text-secondary)]">
            <Eye size={18} className="mr-2" />
            <span className="text-sm font-medium">Canlı Önizleme Modu ({viewState === 'desktop' ? 'Baskı Ebatı' : 'Mobil/Tablet'})</span>
         </div>
         <div className="flex items-center space-x-2">
            {/* Template Save Button */}
            {items.length > 0 && (
              <button
                onClick={() => setShowSaveConfirm(true)}
                className="studio-icon-btn p-1.5 rounded-lg text-[var(--text-muted)] hover:text-emerald-400"
                title="Fasikülü Şablon Olarak Kaydet"
                aria-label="Fasikülü şablon olarak kaydet"
              >
                <Save size={16} />
              </button>
            )}

            {/* Template Load Button */}
            <div className="relative">
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className={`studio-icon-btn p-1.5 rounded-lg ${showTemplates ? 'text-[var(--accent-color)] border border-[var(--accent-muted)]' : ''}`}
                title="Kayıtlı Fasikül Şablonları"
                aria-label="Kayıtlı fasikül şablonlarını aç"
              >
                <BookTemplate size={16} />
              </button>

              {showTemplates && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowTemplates(false)} />
                  <div className="absolute right-0 top-full mt-2 z-50 w-80 rounded-2xl shadow-2xl overflow-hidden" style={{ backgroundColor: 'var(--bg-paper)', border: '1px solid var(--border-color)' }}>
                    <div className="p-3 border-b border-[var(--border-color)] flex items-center justify-between">
                      <h4 className="text-sm font-bold text-[var(--text-primary)]">Kayıtlı Şablonlar</h4>
                      <span className="text-xs text-[var(--text-muted)]">{templates.length} adet</span>
                    </div>
                    <div className="max-h-72 overflow-y-auto custom-scrollbar p-2 space-y-1">
                      {templates.length === 0 ? (
                        <div className="text-center py-6 text-[var(--text-muted)] text-xs">
                          <BookTemplate size={24} className="mx-auto mb-2 opacity-50" />
                          <p>Henüz kayıtlı şablon yok.</p>
                          <p className="mt-1">Fasikülü oluşturup kaydedin.</p>
                        </div>
                      ) : (
                        templates.map((tpl) => (
                          <div
                            key={tpl.id}
                            onClick={() => handleLoadTemplate(tpl)}
                            className="p-3 rounded-xl bg-[var(--bg-paper)]/50 border border-[var(--border-color)] hover:border-[var(--accent-muted)] cursor-pointer transition-all group"
                          >
                            <div className="flex items-start justify-between">
                              <div className="min-w-0 flex-1">
                                <h5 className="text-sm font-semibold text-[var(--text-primary)] truncate">{tpl.title}</h5>
                                <p className="text-xs text-[var(--text-muted)] mt-0.5">{tpl.description}</p>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--accent-muted)', color: 'var(--accent-color)' }}>
                                    {tpl.activityCount} aktivite
                                  </span>
                                  <span className="text-[10px] text-[var(--text-muted)]">{tpl.pageCount} sayfa</span>
                                  <span className="text-[10px] text-[var(--text-muted)]">{new Date(tpl.createdAt).toLocaleDateString('tr-TR')}</span>
                                </div>
                              </div>
                              <button
                                onClick={(e) => handleDeleteTemplate(e, tpl.id)}
                                className="studio-icon-btn p-1 rounded-lg opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-red-400 transition-all shrink-0 ml-2"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="p-2 border-t border-[var(--border-color)] text-center">
                      <span className="text-[10px] text-[var(--text-muted)]">Bir şablona tıklayarak fasikülü tamamen yükleyin</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* AI Cover Generation */}
            <button
              onClick={async () => {
                if (items.length === 0) {
                  toast.error('Fasikülde içerik bulunamadı.');
                  return;
                }
                setAiLoading(true);
                try {
                  const suggestion = await fascicleAIEngine.generateCoverDesign(metadata, items);
                  const cs = metadata.coverPageSettings;
                  useFascicleStore.getState().updateMetadata({
                    coverPageSettings: {
                      ...(cs || { enabled: true, title: metadata.title, showStudentLine: true }),
                      themeStyle: suggestion.themeStyle,
                      primaryColor: suggestion.primaryColor,
                      subtitle: suggestion.subtitle,
                      customSvgDecorations: suggestion.svgDecorations,
                    }
                  });
                  toast.success('AI kapağı oluşturdu!');
                } catch {
                  toast.error('AI kapak oluşturulamadı.');
                } finally {
                  setAiLoading(false);
                }
              }}
              disabled={aiLoading || items.length === 0}
              className="studio-icon-btn p-1.5 rounded-lg transition-all"
              style={{
                color: aiLoading || items.length === 0 ? 'var(--bg-inset)' : 'var(--text-muted)',
                opacity: aiLoading || items.length === 0 ? 0.4 : 1,
                cursor: aiLoading || items.length === 0 ? 'not-allowed' : 'pointer',
              }}
              title={items.length === 0 ? 'Önce fasiküle aktivite ekleyin' : 'AI ile Kapak Oluştur (içeriğe göre)'}
              aria-label={items.length === 0 ? 'AI kapak: önce aktivite ekleyin' : 'AI ile kapak tasarımı oluştur'}
            >
              <Sparkles size={16} className={aiLoading ? 'animate-spin' : ''} />
            </button>

            {/* Watermark Settings */}
            <button
              onClick={() => setShowWatermarkSettings(true)}
              className={`studio-icon-btn p-1.5 rounded-lg ${metadata.watermarkSettings?.enabled ? 'text-[var(--accent-color)] border border-[var(--accent-muted)]' : ''}`}
              title="Filigran Ayarları"
              aria-label="Filigran ayarlarını aç"
            >
              <Droplets size={16} />
            </button>

            {/* View Toggle */}
            <button 
               onClick={() => setViewState('mobile')}
               className={`studio-icon-btn p-1.5 rounded-lg ${viewState === 'mobile' ? 'text-[var(--accent-color)] border border-[var(--accent-muted)]' : ''}`}
               title="Mobil/Tablet Küçültülmüş Görünüm"
               aria-label="Mobil görünüme geç"
               aria-pressed={viewState === 'mobile'}>
            
              <Smartphone size={16} />
            </button>
            <button 
               onClick={() => setViewState('desktop')}
               className={`studio-icon-btn p-1.5 rounded-lg ${viewState === 'desktop' ? 'text-[var(--accent-color)] border border-[var(--accent-muted)]' : ''}`}
               title="Gerçek Baskı Görünümü"
               aria-label="Baskı (masaüstü) görünümüne geç"
               aria-pressed={viewState === 'desktop'}>
            
              <Monitor size={16} />
            </button>
         </div>
      </div>

      {/* Save as Template Confirm Modal */}
      {showSaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="rounded-2xl p-6 w-full max-w-md" style={{ backgroundColor: 'var(--bg-paper)', border: '1px solid var(--border-color)' }}>
            <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">Şablon Olarak Kaydet</h3>
            <p className="text-sm text-[var(--text-muted)] mb-4">
              Mevcut fasikül ({items.length} aktivite) şablon olarak kaydedilecek. Daha sonra tekrar yükleyebilirsiniz.
            </p>
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Şablon adı (opsiyonel)"
              className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)] transition-colors mb-4"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => { setShowSaveConfirm(false); setTemplateName(''); }}
                className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-color)] hover:bg-[var(--bg-paper)] transition-all"
              >
                İptal
              </button>
              <button
                onClick={handleSaveAsTemplate}
                className="px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all"
                style={{ background: 'var(--accent-color)', color: '#ffffff' }}
              >
                <Save size={16} />
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* A4 Paper Mockup Scroll Area */}
      <div className={`flex-1 overflow-y-auto custom-scrollbar flex flex-col items-center pb-20 transition-transform duration-300 origin-top ${viewState === 'mobile' ? 'scale-[0.85]' : 'scale-100'}`}>
         <div id="fascicle-print-container" className="w-full flex flex-col items-center">
              {/* 1. SAYFA: Kapak Sayfası */}
              {isCoverActive && (
                <FascicleCoverPage 
                  settings={coverSettings} 
                  student={activeStudent} 
                  fascicleTitle={metadata.title} 
                  watermarkSettings={metadata.watermarkSettings} 
                />
              )}

              {/* 2. SAYFA: Dinamik İçindekiler Sayfası */}
              {isTocActive && (
                <FascicleTableOfContentsPage 
                  items={items} 
                  metadata={metadata} 
                  student={activeStudent} 
                  pageNumber={isCoverActive ? 2 : 1}
                  firstContentPageNumber={(isCoverActive ? 1 : 0) + 1 + 1}
                  totalPages={grandTotalPages}
                />
              )}

              {/* İÇERİK SAYFALARI (Items) - FascicleMultiPageRenderer ile Esnek Kırılım */}
              {items.length > 0 ? items.map((item, index) => {
                const currentPageNumber = runningPageCounter;
                runningPageCounter += contentPageCounts[index];

                return (
                  <FascicleMultiPageRenderer
                    key={item.id || index}
                    item={item}
                    itemIndex={index}
                    metadata={metadata}
                    startPageNumber={currentPageNumber}
                    grandTotalPages={grandTotalPages}
                    renderWatermark={renderWatermark}
                  />
                );
              }) : (
                 <div className="glass-layer-3 p-12 rounded-[var(--radius-premium)] text-center max-w-md mt-12 no-print">
                    <div className="w-20 h-20 bg-[var(--bg-paper)] rounded-2xl flex items-center justify-center mx-auto mb-6 text-[var(--text-muted)]">
                       <LayoutTemplate size={40} />
                    </div>
                    <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">Fasikülünüz Henüz Boş</h3>
                    <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
                       Matematik, Okuma veya Sınav stüdyolarından içerik ekleyerek disleksi dostu bir fasikül oluşturmaya başlayın.
                    </p>
                 </div>
              )}

              {/* SON SAYFA: Gelişim Raporu & Değerlendirme Sayfası */}
              {isSummaryActive && items.length > 0 && (
                <FascicleExecutiveSummaryPage
                  items={items}
                  metadata={metadata}
                  student={activeStudent}
                  totalPages={grandTotalPages}
                  executiveSummary={executiveSummary}
                  onGenerateSummary={handleGenerateSummary}
                  isGeneratingSummary={summaryLoading}
                />
              )}
          </div>
       </div>

      <FascicleWatermarkSettingsModal
        isOpen={showWatermarkSettings}
        onClose={() => setShowWatermarkSettings(false)}
      />
    </div>
  );
};
