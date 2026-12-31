/**
 * Sınav Stüdyosu — Format Toolbar + Bağımsız Scroll + Accordion Sol Blok
 */

import React, { useState, useEffect, useRef } from 'react';
import { useSinavStore } from '../../store/useSinavStore';
import { printService } from '../../utils/printService';
import { generateExamViaAPI } from '../../services/sinavService';
import { PrintConfig, DEFAULT_PRINT_CONFIG, normalizePrintConfig, isSinav } from '../../types/sinav';
import { KazanimPicker } from './KazanimPicker';
import { SoruAyarlari } from './SoruAyarlari';
import { SinavOnizleme } from './SinavOnizleme';
import { CevapAnahtariComponent } from './CevapAnahtari';
import { AppError } from '../../utils/AppError';
import { BrandedLoadingAnimation } from '../shared/BrandedLoadingAnimation';
import { worksheetService } from '../../services/worksheetService';
import { useAuthStore } from '../../store/useAuthStore';
import { useStudentStore } from '../../store/useStudentStore';
import { useFascicleStore } from '../../store/useFascicleStore';
import { ActivityType } from '../../types';
import type { Student } from '../../types/student';

import { logError } from '../../utils/logger.js';
type TabType = 'onizleme' | 'cevap-anahtari';

const SectionHeader: React.FC<{ icon: string; title: string; badge?: string; isOpen: boolean; onToggle: () => void; }> = ({ icon, title, badge, isOpen, onToggle }) => (
  <button onClick={onToggle} className="w-full flex items-center justify-between px-3.5 py-2.5 bg-transparent hover:bg-accent/5 transition-all duration-300 group rounded-xl">
    <div className="flex items-center gap-2.5">
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm transition-all duration-300 ${isOpen ? 'bg-accent text-white shadow-xs shadow-accent/20' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] group-hover:bg-accent/10 group-hover:text-accent'}`}>
        <span>{icon}</span>
      </div>
      <div className="flex flex-col items-start text-left">
        <span className={`text-xs font-bold tracking-tight transition-colors ${isOpen ? 'text-accent' : 'text-[var(--text-primary)] group-hover:text-accent'}`}>{title}</span>
        {badge && <span className="text-[9px] font-bold text-accent/80 uppercase tracking-wider">{badge}</span>}
      </div>
    </div>
    <span className={`text-[var(--text-muted)] text-xs transition-all duration-300 ${isOpen ? 'rotate-180 text-accent' : 'group-hover:text-accent/70'}`}>
      ▼
    </span>
  </button>
);

// Format kontrol satırı (label + seçenek butonları)
const _FmtRow: React.FC<{
  label: string;
  children: React.ReactNode;
}> = ({ label, children }) => (
  <div className="flex items-center gap-2 flex-wrap">
    <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide min-w-[52px]">{label}</span>
    <div className="flex gap-1 flex-wrap">{children}</div>
  </div>
);

const FmtBtn: React.FC<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  icon?: string;
  title?: string;
}> = ({ active, onClick, children, icon, title }) => (
  <button
    onClick={onClick}
    title={title}
    className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 flex items-center justify-center gap-2 transition-all duration-300 ${active
      ? 'bg-accent text-white border-accent shadow-lg shadow-accent/20 scale-105 z-10'
      : 'bg-[var(--bg-paper)]/90 text-[var(--text-muted)] border-[var(--border-color)] hover:border-accent/30 hover:text-accent hover:bg-[var(--bg-paper)] hover:shadow-md'
      }`}
  >
    {icon && <span className="text-sm">{icon}</span>}
    {children}
  </button>
);

interface SinavStudyosuProps {
  initialData?: unknown;
  onBack?: () => void;
}

/** unknown hydration girdisinden güvenli kayıt çıkarır (any yasak). */
const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

export const SinavStudyosu: React.FC<SinavStudyosuProps> = ({ initialData, onBack }) => {
  const {
    ayarlar,
    setSinif,
    setSecilenUniteler,
    setSecilenKazanimlar,
    setSoruDagilimi,
    setAyarlar,
    aktifSinav,
    setAktifSinav,
    isGenerating,
    setIsGenerating,
    addKaydedilmisSinav,
  } = useSinavStore();

  const { activeStudent } = useStudentStore();

  // --- SYNC WITH GLOBAL STUDENT ---
  useEffect(() => {
    if (activeStudent) {
      const grade = parseInt(activeStudent.grade?.replace('. Sınıf', '') || '1');
      if (!isNaN(grade)) {
        setSinif(grade);
      }
    }
  }, [activeStudent]);

  // --- INITIAL DATA LOAD (HYDRATION) ---
  useEffect(() => {
    if (!initialData) return;
    const root = asRecord(initialData);
    const dataObj = asRecord(root?.content) ?? root ?? asRecord(initialData);
    // Sınav nesnesi genelde data[0], content[0] veya dizi kökündedir
    const candidates: unknown[] = [];
    if (dataObj) {
      if (Array.isArray(dataObj.data)) candidates.push(...(dataObj.data as unknown[]));
      if (Array.isArray(dataObj.content)) candidates.push(...(dataObj.content as unknown[]));
    }
    if (Array.isArray(initialData)) candidates.push(...(initialData as unknown[]));

    const exam = candidates.find(isSinav) ?? null;

    if (exam) {
      setAktifSinav(exam);
      if (dataObj && 'printConfig' in dataObj) setPrintConfig(normalizePrintConfig(dataObj.printConfig));
      setActiveTab('onizleme');
    }
  }, [initialData]);

  const [activeTab, setActiveTab] = useState<TabType>(() => {
    const saved = localStorage.getItem('sinav_studyosu_active_tab') as TabType | null;
    return saved || 'onizleme';
  });

  useEffect(() => {
    localStorage.setItem('sinav_studyosu_active_tab', activeTab);
  }, [activeTab]);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [printConfig, setPrintConfig] = useState<PrintConfig>(DEFAULT_PRINT_CONFIG);
  const printRef = useRef<HTMLDivElement>(null);
  const [isSavingToWorkbook, setIsSavingToWorkbook] = useState(false);
  const [savedExamDocId, setSavedExamDocId] = useState<string | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareUserId, setShareUserId] = useState('');
  const [_assignedStudentId, setAssignedStudentId] = useState<string | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  // Accordion state
  const [openSections, setOpenSections] = useState({
    sinif: true,
    kazanim: true,
    ayarlar: true,
    basariMimarisi: false,
  });
  const toggleSection = (key: keyof typeof openSections) =>
    setOpenSections((p) => ({ ...p, [key]: !p[key] }));

  const updateConfig = <K extends keyof PrintConfig>(key: K, val: PrintConfig[K]) =>
    setPrintConfig((c) => ({ ...c, [key]: val }));

  const handleGenerateExam = async (): Promise<void> => {
    setError(null);
    setSuccessMessage(null);
    try {
      setIsGenerating(true);
      const sinav = await generateExamViaAPI(ayarlar);
      setAktifSinav(sinav);
      addKaydedilmisSinav(sinav);
      setActiveTab('onizleme');
    } catch (err: unknown) {
      if (err instanceof AppError) setError(err.userMessage);
      else setError('Sınav oluşturulurken beklenmeyen bir hata oluştu.');
    } finally {
      setIsGenerating(false);
    }
  };

  const canGenerate = () =>
    ayarlar.sinif !== null &&
    ayarlar.secilenKazanimlar.length > 0 &&
    (ayarlar.soruDagilimi['coktan-secmeli'] +
      ayarlar.soruDagilimi['dogru-yanlis-duzeltme'] +
      ayarlar.soruDagilimi['bosluk-doldurma'] +
      ayarlar.soruDagilimi['acik-uclu']) >= 4;

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleDownload = async () => {
    if (!aktifSinav) return;
    setIsDownloading(true);
    try {
      await printService.generatePdf('#sinav-print-target', aktifSinav.baslik, {
        action: 'download',
        quality: 'high'
      });
      showSuccess('PDF indirildi!');
    } catch (error: unknown) {
      logError('İndirme hatası:', { hata: error instanceof Error ? error.message : 'Bilinmeyen hata' });
      setError('PDF oluşturulurken bir hata oluştu.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = async () => {
    if (!aktifSinav) return;
    setIsDownloading(true);
    try {
      await printService.generatePdf('#sinav-print-target', aktifSinav.baslik, { action: 'print' });
    } catch (error: unknown) {
      logError('Yazdırma hatası:', { hata: error instanceof Error ? error.message : 'Bilinmeyen hata' });
      setError('Yazdırma başlatılamadı.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleAddToFascicle = () => {
    if (!aktifSinav) return;
    const { addItem, items } = useFascicleStore.getState();
    addItem({
      id: crypto.randomUUID(),
      type: ActivityType.SINAV,
      difficulty: 'Orta',
      pageCount: Math.ceil((aktifSinav.sorular?.length || 1) / 4), // Soru sayısına göre tahmini sayfa
      order: items.length,
      content: { ...aktifSinav, printConfig },

    });
    showSuccess('Kitapçığa eklendi!');
  };

  const handleSaveExam = async () => {
    if (!aktifSinav) return;
    const user = useAuthStore.getState().user;
    if (!user) { setError('Lütfen giriş yapın.'); return; }
    try {
      setIsSavingToWorkbook(true);
      const saved = await worksheetService.saveWorksheet(
        user.id,
        aktifSinav.baslik || 'Türkçe Sınavı',
        ActivityType.SINAV,
        [{
          title: aktifSinav.baslik || 'Türkçe Sınavı',
          instruction: 'Soruları dikkatlice okuyunuz.',
          activityType: ActivityType.SINAV,
          data: [aktifSinav],
          printConfig,
        }],
        'fa-solid fa-file-lines',
        { id: 'reading-comprehension', title: 'Okuduğunu Anlama' },
        undefined,
        undefined,
        activeStudent?.id,
        activeStudent?.name
      );
      setSavedExamDocId(saved.id);
      showSuccess('Sınav kaydedildi!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Bilinmeyen hata';
      setError(`Kaydetme hatası: ${msg}`);
    } finally {
      setIsSavingToWorkbook(false);
    }
  };

  const handleShareExam = () => {
    if (!savedExamDocId) {
      handleSaveExam().then(() => setShowShareModal(true));
      return;
    }
    setShowShareModal(true);
  };

  const handleConfirmShare = async () => {
    if (!savedExamDocId || !shareUserId.trim()) return;
    setIsSharing(true);
    try {
      const user = useAuthStore.getState().user;
      const displayName =
        user && typeof user === 'object' && 'displayName' in user && typeof user.displayName === 'string'
          ? user.displayName
          : '';
      await worksheetService.shareWorksheet(savedExamDocId, user?.id || '', displayName, shareUserId.trim());
      showSuccess('Sınav paylaşıldı!');
      setShowShareModal(false);
      setShareUserId('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Paylaşma hatası';
      setError(msg);
    } finally {
      setIsSharing(false);
    }
  };

  const handleAssignToStudent = async (studentId: string, studentName: string) => {
    if (!aktifSinav) return;
    setIsAssigning(true);
    try {
      const user = useAuthStore.getState().user;
      if (!user) { setError('Lütfen giriş yapın.'); return; }
      const saved = await worksheetService.saveWorksheet(
        user.id,
        aktifSinav.baslik || 'Türkçe Sınavı',
        ActivityType.SINAV,
        [{
          title: aktifSinav.baslik || 'Türkçe Sınavı',
          instruction: 'Soruları dikkatlice okuyunuz.',
          activityType: ActivityType.SINAV,
          data: [aktifSinav],
          printConfig,
        }],
        'fa-solid fa-user-graduate',
        { id: 'assigned-exams', title: 'Öğrenci Sınavları' },
        undefined,
        undefined,
        studentId,
        studentName,
      );
      setSavedExamDocId(saved.id);
      setAssignedStudentId(studentId);
      showSuccess(`"${studentName}" öğrencisine atandı!`);
      setShowAssignModal(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Atama hatası';
      setError(msg);
    } finally {
      setIsAssigning(false);
    }
  };

  const kazanimCount = ayarlar.secilenKazanimlar.length;
  const toplamSoru =
    ayarlar.soruDagilimi['coktan-secmeli'] +
    ayarlar.soruDagilimi['dogru-yanlis-duzeltme'] +
    ayarlar.soruDagilimi['bosluk-doldurma'] +
    ayarlar.soruDagilimi['acik-uclu'];

  return (
    <div className="h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] font-lexend overflow-hidden selection:bg-accent/20 selection:text-accent">

      {/* Background Decor */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-accent/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      {/* Header */}
      <div className="flex-none px-6 py-3 border-b border-[var(--border-color)] bg-[var(--bg-paper)]/85 backdrop-blur-2xl flex items-center justify-between gap-4 z-50 shadow-sm">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="w-10 h-10 rounded-xl flex items-center justify-center transition-all border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-accent shadow-sm"
              title="Geri Dön"
            >
              <i className="fa-solid fa-arrow-left text-sm"></i>
            </button>
          )}
          <div className="w-10 h-10 bg-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/20 text-white font-bold">
            <span className="text-xl">📝</span>
          </div>
          <div>
            <h1 className="text-lg font-black text-[var(--text-primary)] tracking-tight leading-none">
              Türkçe Sınav Stüdyosu
            </h1>
            <p className="text-[10px] text-accent/80 font-bold uppercase tracking-widest mt-1 opacity-80">MEB 2024-2025 · AI Destekli Sınav Mimarisi</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {ayarlar.sinif && (
            <div className="px-3 py-1.5 rounded-xl bg-accent/10 border border-accent/20 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              <span className="text-[11px] font-bold text-accent">{ayarlar.sinif}. Sınıf</span>
            </div>
          )}
          {kazanimCount > 0 && (
            <div className="px-3 py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" />
              <span className="text-[11px] font-bold text-purple-400">{kazanimCount} Kazanım</span>
            </div>
          )}
          <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]/50 flex items-center gap-2">
            <span className="text-[11px] font-bold text-[var(--text-muted)]">{toplamSoru} Soru</span>
          </div>
        </div>
      </div>



      {/* Ana Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden min-h-0">

        {/* SOL PANEL (SaaS Premium Sidebar) */}
        <div className="lg:col-span-3 flex flex-col bg-[var(--bg-paper)]/50 backdrop-blur-3xl border-r border-[var(--border-color)] shadow-[20px_0_40px_-20px_rgba(0,0,0,0.05)] z-20 overflow-hidden min-h-0">


          {/* Sticky Oluştur Butonu (Üste Taşındı) */}
          <div className="flex-none p-5 bg-[var(--bg-paper)]/90 backdrop-blur-2xl border-b border-[var(--border-color)] z-30 shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
            <button
              onClick={handleGenerateExam}
              disabled={!canGenerate() || isGenerating}
              className={`relative w-full py-4.5 rounded-2xl font-black text-sm tracking-tight text-white transition-all duration-500 flex items-center justify-center gap-3 overflow-hidden group shadow-xl ${canGenerate() && !isGenerating ? 'bg-accent hover:bg-accent/90 shadow-accent/20 hover:translate-y-[-4px] active:scale-95 active:translate-y-0' : 'bg-[var(--bg-secondary)]/50 cursor-not-allowed text-[var(--text-muted)] shadow-none'}`}
            >
              {canGenerate() && !isGenerating && (
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-[150%] skew-x-[-20deg] group-hover:translate-x-[150%] transition-transform duration-1000 ease-in-out" />
              )}
              {isGenerating ? (
                <><svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>AI Motoru Üretiyor...</>
              ) : (
                <>Sınavı Oluştur <i className="fa-solid fa-sparkles text-xs opacity-70 animate-pulse"></i></>
              )}
            </button>
            {!canGenerate() && !isGenerating && (
              <div className="mt-4 p-3 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-color)]">
                <p className="text-[10px] text-[var(--text-muted)] text-center font-bold uppercase tracking-widest leading-relaxed">
                  {ayarlar.sinif === null ? 'Sınıf seçimi bekleniyor' : kazanimCount === 0 ? 'Kazanım haritası tamamlanmalı' : toplamSoru < 4 ? `Hedef: En az 4 soru (${4 - toplamSoru} eksik)` : ''}
                </p>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">

            {/* Sınıf Seçimi */}
            <div className="bg-[var(--bg-paper)]/70 backdrop-blur-md rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden transition-all duration-300 hover:shadow-md hover:translate-y-[-2px]">
              <SectionHeader icon="🏫" title="Sınıf Seçimi" badge={ayarlar.sinif ? `${ayarlar.sinif}. Sınıf` : undefined} isOpen={openSections.sinif} onToggle={() => toggleSection('sinif')} />
              <div className={`transition-all duration-500 ease-in-out ${openSections.sinif ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                <div className="px-5 pb-5 pt-1">
                  <div className="bg-[var(--bg-secondary)]/50 p-2 rounded-2xl border border-[var(--border-color)]">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
                        <button key={g} onClick={() => setSinif(g)}
                          className={`py-3 rounded-xl text-xs font-black transition-all duration-300 ${ayarlar.sinif === g ? 'bg-accent text-white shadow-lg shadow-accent/20 scale-105 z-10' : 'text-[var(--text-muted)] hover:bg-[var(--bg-paper)] hover:text-accent hover:shadow-sm'}`}>
                          {g}.
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Kazanımlar */}
            <div className="bg-[var(--bg-paper)]/70 backdrop-blur-md rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden transition-all duration-300 hover:shadow-md hover:translate-y-[-2px]">
              <SectionHeader icon="🎯" title="Kazanımlar" badge={kazanimCount > 0 ? `${kazanimCount} seçildi` : undefined} isOpen={openSections.kazanim} onToggle={() => toggleSection('kazanim')} />
              <div className={`transition-all duration-500 ease-in-out ${openSections.kazanim ? 'max-h-none opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                <div className="px-5 pb-5 pt-1">
                  <KazanimPicker selectedGrade={ayarlar.sinif} selectedUnites={ayarlar.secilenUniteler} selectedKazanimlar={ayarlar.secilenKazanimlar} onUniteChange={setSecilenUniteler} onKazanimChange={setSecilenKazanimlar} />
                </div>
              </div>
            </div>

            {/* Soru Ayarları */}
            <div className="bg-[var(--bg-paper)]/70 backdrop-blur-md rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden transition-all duration-300 hover:shadow-md hover:translate-y-[-2px]">
              <SectionHeader icon="⚙️" title="Soru Ayarları" badge={toplamSoru > 0 ? `${toplamSoru} soru` : undefined} isOpen={openSections.ayarlar} onToggle={() => toggleSection('ayarlar')} />
              <div className={`transition-all duration-500 ease-in-out ${openSections.ayarlar ? 'max-h-none opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                <div className="px-5 pb-5 pt-1">
                  {ayarlar.secilenKazanimlar.length > 0 ? (
                    <SoruAyarlari ayarlar={ayarlar} onSoruDagilimiChange={setSoruDagilimi} onOzelKonuChange={(k) => setAyarlar({ ozelKonu: k })} printConfig={printConfig} onPrintConfigChange={updateConfig} />
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 border-2 border-dashed border-[var(--border-color)]/50 rounded-2xl bg-[var(--bg-primary)]">
                      <div className="w-12 h-12 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center mb-3 text-2xl opacity-40">🎯</div>
                      <span className="text-[11px] font-bold text-[var(--text-muted)] text-center px-4 uppercase tracking-wider leading-relaxed">Kazanım haritası tamamlandıktan sonra açılır</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Başarı Anı Mimarisi */}
            <div className="border-b border-[var(--border-color)]">
              <SectionHeader icon="🌟" title="Başarı Anı Mimarisi" isOpen={openSections.basariMimarisi} onToggle={() => toggleSection('basariMimarisi')} />
              <div className={`transition-all duration-300 ease-in-out ${openSections.basariMimarisi ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                <div className="px-5 pb-5 pt-1 space-y-2.5 text-xs text-[var(--text-muted)] font-medium tracking-wide">
                  {[['🟢', 'İlk 2 soru — Basit ZPD'], ['🟡', '3-4. soru — Kademeli Geçiş'], ['🔴', '5+ — Bağımsız Çalışma']].map(([ic, tx]) => (
                    <div key={tx} className="flex items-center gap-3 bg-[var(--bg-secondary)]/80 px-4 py-2.5 rounded-xl border border-[var(--border-color)]/50">
                      <span className="text-base leading-none">{ic}</span><span>{tx}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {error && (
              <div className="m-5 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-[13px] text-red-400 font-medium flex items-start gap-3">
                <span className="text-lg leading-none">⚠️</span>
                <span>{error}</span>
                <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-300">✕</button>
              </div>
            )}

          </div>

        </div>

        {/* SAĞ PANEL */}
        <div className="lg:col-span-9 flex flex-col overflow-hidden min-h-0">

          {/* Ana Actions Toolbar */}
          <div className="flex-none bg-[var(--bg-paper)]/50 backdrop-blur-3xl border-b border-[var(--border-color)] px-6 py-3 flex flex-wrap items-center justify-between gap-4 z-10 transition-all duration-300">
            <div className="flex bg-[var(--bg-secondary)]/50 p-1 rounded-2xl backdrop-blur-md">
              {(['onizleme', 'cevap-anahtari'] as TabType[]).map((tab) => (
                <button key={tab} onClick={() => setActiveTab(tab)} disabled={!aktifSinav}
                  className={`px-5 py-2 rounded-xl font-bold text-xs transition-all duration-300 ${activeTab === tab ? 'bg-[var(--bg-paper)] text-accent shadow-lg shadow-accent/10 scale-105' : aktifSinav ? 'text-[var(--text-muted)] hover:text-accent' : 'text-[var(--text-muted)] opacity-70 cursor-not-allowed'}`}>
                  {tab === 'onizleme' ? <span className="flex items-center gap-2">👁️ <span className="hidden sm:inline">Önizleme</span></span> : <span className="flex items-center gap-2">✓ <span className="hidden sm:inline">Cevap Anahtarı</span></span>}
                </button>
              ))}
            </div>

            <div className="flex gap-2 flex-wrap">
              {[
                { label: 'Kaydet', icon: '💾', fn: handleSaveExam, loading: isSavingToWorkbook, color: 'hover:bg-accent', disabled: !aktifSinav || isSavingToWorkbook },
                { label: 'Paylaş', icon: '🔗', fn: handleShareExam, loading: false, color: 'hover:bg-purple-600', disabled: !aktifSinav },
                { label: 'Öğrenciye Ata', icon: '👤', fn: () => setShowAssignModal(true), loading: false, color: 'hover:bg-amber-600', disabled: !aktifSinav },
              ].map(({ label, icon, fn, color, disabled }) => (
                <button key={label} onClick={fn} disabled={disabled}
                  className={`toolbar-btn bg-[var(--bg-paper)]/90 border-2 border-[var(--border-color)] text-[var(--text-muted)] ${color} hover:text-white shadow-sm hover:shadow-lg backdrop-blur-md hover:translate-y-[-2px]`}>
                  <span className="text-base">{icon}</span><span className="hidden lg:inline">{label}</span>
                </button>
              ))}
              <button
                onClick={handleAddToFascicle}
                disabled={!aktifSinav || isSavingToWorkbook}
                className="toolbar-btn bg-emerald-600 text-[var(--bg-primary)] border-none shadow-lg shadow-emerald-100 hover:bg-emerald-700 hover:translate-y-[-2px] active:scale-95"
              >
                <span className="text-base">📚</span><span className="hidden sm:inline">Kitapçık</span>
              </button>
              <div className="w-px h-8 bg-[var(--border-color)] mx-2 self-center opacity-40"></div>
              <button
                onClick={handlePrint}
                disabled={!aktifSinav || isDownloading}
                className="toolbar-btn bg-[var(--text-primary)] text-[var(--bg-primary)] border-none shadow-lg hover:bg-black hover:translate-y-[-2px]"
              >
                <i className="fa-solid fa-print"></i> <span className="hidden sm:inline">Yazdır</span>
              </button>
              <button
                onClick={handleDownload}
                disabled={!aktifSinav || isDownloading}
                className="toolbar-btn bg-rose-600 text-[var(--bg-primary)] border-none shadow-lg shadow-rose-100 hover:bg-rose-700 hover:translate-y-[-2px]"
              >
                {isDownloading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <span className="text-base">📄</span>}
                <span className="hidden sm:inline">İndir</span>
              </button>
            </div>
          </div>

          {/* Format Settings Sub-Toolbar */}
          {aktifSinav && activeTab === 'onizleme' && (
            <div className="flex-none bg-accent/5 backdrop-blur-3xl border-b border-accent/10 px-6 py-2.5 flex flex-wrap items-center gap-x-8 gap-y-3 z-0 anim-slide-in shadow-[inset_0_8px_16px_-8px_rgba(0,0,0,0.05)]">
              <div className="flex items-center gap-2 bg-[var(--bg-paper)]/50 p-1 rounded-2xl border border-[var(--border-color)] shadow-sm backdrop-blur-md">
                <span className="text-[9px] text-accent/70 font-black uppercase tracking-widest pl-2 pr-1">Tasarım</span>
                <FmtBtn active={printConfig.fontFamily === 'helvetica'} onClick={() => updateConfig('fontFamily', 'helvetica')} title="Inter Yazı Tipi">Inter</FmtBtn>
                <FmtBtn active={printConfig.fontFamily === 'times'} onClick={() => updateConfig('fontFamily', 'times')} title="Times New Roman">Times</FmtBtn>
                <div className="w-px h-5 bg-accent/20 mx-1"></div>
                {([9, 10, 11, 12] as const).map((s) => (
                  <FmtBtn key={s} active={printConfig.fontSize === s} onClick={() => updateConfig('fontSize', s)} title={`${s} Punto`}>{s}pt</FmtBtn>
                ))}
              </div>

              <div className="flex items-center gap-2 bg-[var(--bg-paper)]/50 p-1 rounded-2xl border border-[var(--border-color)] shadow-sm backdrop-blur-md">
                <span className="text-[9px] text-accent/70 font-black uppercase tracking-widest pl-2 pr-1">Yerleşim</span>
                <FmtBtn active={printConfig.marginMm === 10} onClick={() => updateConfig('marginMm', 10)} title="Dar Kenar Boşluğu (10mm)" icon="⤢">Dar</FmtBtn>
                <FmtBtn active={printConfig.marginMm === 18} onClick={() => updateConfig('marginMm', 18)} title="Normal Kenar Boşluğu (18mm)" icon="◻️">Orta</FmtBtn>
                <FmtBtn active={printConfig.marginMm === 25} onClick={() => updateConfig('marginMm', 25)} title="Geniş Kenar Boşluğu (25mm)" icon="⤡">Geniş</FmtBtn>
                <div className="w-px h-5 bg-accent/20 mx-1"></div>
                <FmtBtn active={printConfig.columns === 1} onClick={() => updateConfig('columns', 1)} icon="📄">Tek</FmtBtn>
                <FmtBtn active={printConfig.columns === 2} onClick={() => updateConfig('columns', 2)} icon="📖">Çift</FmtBtn>
              </div>

              <div className="flex items-center gap-2 bg-[var(--bg-paper)]/50 p-1 rounded-2xl border border-[var(--border-color)] shadow-sm backdrop-blur-md">
                <span className="text-[9px] text-accent/70 font-black uppercase tracking-widest pl-2 pr-1">Metin</span>
                <FmtBtn active={printConfig.textAlign === 'left'} onClick={() => updateConfig('textAlign', 'left')} title="Sola Dayalı" icon="⫷">Sola</FmtBtn>
                <FmtBtn active={printConfig.textAlign === 'justify'} onClick={() => updateConfig('textAlign', 'justify')} title="İki Yana Yasla" icon="⫹">Yasla</FmtBtn>
                <div className="w-px h-5 bg-accent/20 mx-1"></div>
                <FmtBtn active={printConfig.lineHeight === 1.4} onClick={() => updateConfig('lineHeight', 1.4)} title="Sıkı Satır">1.4</FmtBtn>
                <FmtBtn active={printConfig.lineHeight === 1.6} onClick={() => updateConfig('lineHeight', 1.6)} title="Normal Satır">1.6</FmtBtn>
                <FmtBtn active={printConfig.lineHeight === 1.8} onClick={() => updateConfig('lineHeight', 1.8)} title="Ayrık Satır">1.8</FmtBtn>
              </div>
            </div>
          )}


          {/* Toast */}
          {successMessage && (
            <div className="absolute top-14 right-5 z-50 anim-slide-in bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 font-semibold text-sm">
              ✅ {successMessage}
            </div>
          )}

          {/* İçerik */}
          <div ref={printRef} className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--bg-secondary)]/30">
            <div className="p-8 lg:p-12 min-h-full flex justify-center">
              {isGenerating ? (
                <div className="flex items-center justify-center w-full">
                  <BrandedLoadingAnimation
                    size="medium"
                    title="Sınav Üretiliyor"
                    messages={["Sorular oluşturuluyor...", "Cevap anahtarı hazırlanıyor...", "MEB formatı uygulanıyor..."]}
                  />
                </div>
              ) : aktifSinav ? (
                <div className="anim-fade-in w-full max-w-[900px]">
                  {activeTab === 'onizleme' ? (
                    <div className="shadow-[0_20px_50px_-12px_rgba(0,0,0,0.15)] rounded-2xl overflow-hidden ring-1 ring-white/60">
                      <SinavOnizleme sinav={aktifSinav} showAnswers={false} config={printConfig} />
                    </div>
                  ) : (
                    <div className="bg-[var(--bg-paper)]/90 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-[var(--border-color)]">
                      <CevapAnahtariComponent cevapAnahtari={aktifSinav.cevapAnahtari} sinavBaslik={aktifSinav.baslik} config={printConfig} />
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-32 text-[var(--text-muted)] opacity-70 space-y-6">
                  <div className="w-32 h-32 bg-[var(--bg-paper)]/50 backdrop-blur-xl rounded-full flex items-center justify-center shadow-xl border border-[var(--border-color)] group">
                    <span className="text-6xl opacity-30 group-hover:scale-110 transition-transform duration-500">📝</span>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-black text-[var(--text-muted)] tracking-tight">Önizleme Alanı</p>
                    <p className="text-sm text-[var(--text-muted)] mt-2 font-medium">
                      Sol panelden ayarları yapın ve <strong className="text-accent">Sınavı Oluştur</strong>'a basın.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ÖĞRENCİYE ATA MODAL */}
      {showAssignModal && (
        <div className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center" onClick={() => setShowAssignModal(false)}>
          <div className="bg-[var(--bg-paper)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-3xl p-6 w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-black text-[var(--text-primary)] mb-4">Öğrenciye Ata</h2>
            {useStudentStore.getState().students.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">Henüz öğrenci eklenmemiş. Lütfen önce öğrenci ekleyin.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {useStudentStore.getState().students.map((s: Student) => (
                  <button
                    key={s.id}
                    onClick={() => handleAssignToStudent(s.id, s.name)}
                    disabled={isAssigning}
                    className="w-full text-left px-4 py-3 rounded-2xl border border-[var(--border-color)] hover:border-amber-400 hover:bg-amber-500/10 transition-all flex items-center gap-3 group text-[var(--text-primary)]"
                  >
                    <span className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-500 font-bold text-sm">
                      {s.name.charAt(0)}
                    </span>
                    <div>
                      <div className="font-bold text-sm text-[var(--text-primary)]">{s.name}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">{s.grade} · {s.learningStyle}</div>
                    </div>
                    {isAssigning && <span className="ml-auto text-amber-500"><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg></span>}
                  </button>
                ))}
              </div>
            )}
            <button onClick={() => setShowAssignModal(false)} className="mt-4 w-full py-2.5 rounded-2xl bg-[var(--bg-secondary)] text-[var(--text-primary)] font-bold text-sm hover:bg-accent/10 transition-all">İptal</button>
          </div>
        </div>
      )}

      {/* PAYLAŞIM MODAL */}
      {showShareModal && (
        <div className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center" onClick={() => setShowShareModal(false)}>
          <div className="bg-[var(--bg-paper)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-3xl p-6 w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-black text-[var(--text-primary)] mb-4">Sınavı Paylaş</h2>
            <p className="text-sm text-[var(--text-muted)] mb-3">Paylaşmak istediğiniz kullanıcının ID'sini girin:</p>
            <input
              type="text"
              value={shareUserId}
              onChange={(e) => setShareUserId(e.target.value)}
              placeholder="Kullanıcı ID'si"
              className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] text-[var(--text-primary)] text-sm font-medium focus:border-purple-400 focus:outline-none"
            />
            <div className="flex gap-2 mt-4">
              <button onClick={handleConfirmShare} disabled={isSharing || !shareUserId.trim()}
                className="flex-1 py-2.5 rounded-2xl bg-purple-600 text-white font-bold text-sm hover:bg-purple-700 transition-all disabled:opacity-50">
                {isSharing ? 'Paylaşılıyor...' : 'Paylaş'}
              </button>
              <button onClick={() => setShowShareModal(false)} className="flex-1 py-2.5 rounded-2xl bg-[var(--bg-secondary)] text-[var(--text-primary)] font-bold text-sm hover:bg-accent/10 transition-all">İptal</button>
            </div>
          </div>
        </div>
      )}

      {/* GİZLİ BASKI KATMANI — Sadece Sınav */}
      {aktifSinav && (
        <div id="sinav-print-target" className="hidden">
          <style>{`
            @media print {
              #sinav-print-target .sinav-soru-wrapper {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
              }
              #sinav-print-target .sinav-onizleme {
                padding: 6mm 8mm !important;
              }
              #sinav-print-target .sorular-container {
                gap: 3mm !important;
              }
            }
          `}</style>
          <SinavOnizleme sinav={aktifSinav} showAnswers={false} config={printConfig} isPrinting={true} />
        </div>
      )}

      <style>{`
        .toolbar-btn {
          display: flex; align-items: center; gap: 0.5rem;
          padding: 0.5rem 1rem; border-radius: 1rem;
          font-weight: 800; font-size: 0.75rem; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .toolbar-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: hsl(var(--accent-h) var(--accent-s) var(--accent-l) / 0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: hsl(var(--accent-h) var(--accent-s) var(--accent-l) / 0.3); }
        .anim-fade-in { animation: fadeIn 0.6s cubic-bezier(0.23, 1, 0.32, 1) forwards; }
        .anim-slide-in { animation: slideIn 0.5s cubic-bezier(0.23, 1, 0.32, 1) forwards; }
        @keyframes fadeIn { from { opacity:0; transform:scale(0.98) translateY(10px); } to { opacity:1; transform:scale(1) translateY(0); } }
        @keyframes slideIn { from { opacity:0; transform:translateY(-20px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  );
};
