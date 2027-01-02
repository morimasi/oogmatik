import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ActivityType,
  WorksheetData,
  Activity,
  GeneratorOptions,
  ActivityCategory,
  ActiveCurriculumSession,
} from '../types';
import { ACTIVITY_CATEGORIES, ACTIVITIES } from '../constants';
import { STUDIO_GROUPS } from '../constants/studios';
import * as generators from '../services/generators';
import { GeneratorView } from './GeneratorView';
import { statsService } from '../services/statsService';
import { activityService } from '../services/generators/ActivityService';
import { GeneratorMode } from '../services/generators/core/types';
import { adminService } from '../services/adminService';
import { useStudentStore } from '../store/useStudentStore';
import { useRBAC } from '../hooks/useRBAC';
import { PermissionModule } from '../types/rbac-advanced';
import { logError } from '../utils/logger.js';
import { BrandedLoadingAnimation } from './shared/BrandedLoadingAnimation';
import './PremiumPopupStyles.css';

interface StudioItem {
  id: string;
  label: string;
  icon: string;
  color?: string;
  actionType: 'callback' | 'event';
  eventName?: string;
  onClick?: () => void;
}

interface SidebarProps {
  selectedActivity: ActivityType | null;
  onSelectActivity: (id: ActivityType | null) => void;
  setWorksheetData: (data: WorksheetData) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  isLoading: boolean;
  isSidebarOpen: boolean;
  closeSidebar: () => void;
  onAddToHistory: (activityType: ActivityType, data: WorksheetData) => void;
  isExpanded?: boolean;
  onOpenOCR?: () => void;
  onOpenCurriculum?: () => void;
  onOpenReadingStudio?: () => void;
  onOpenMathStudio?: () => void;
  onOpenSuperTurkce?: () => void;
  onOpenInfographicStudio?: () => void;
  onOpenActivityStudio?: () => void;
  onOpenScreening?: () => void;
  onOpenAssessment?: () => void;
  onOpenSinavStudyosu?: () => void;
  onOpenMatSinavStudyosu?: () => void;
  onOpenMatProblemStudyosu?: () => void;
  onOpenAiOkumaStudio?: () => void;
  onOpenSariKitapStudio?: () => void;
  onOpenKelimeCumleStudio?: () => void;
  onOpenFascicleStudio?: () => void;
  onOpenHybridStudio?: () => void;
  activeCurriculumSession?: ActiveCurriculumSession | null;
  width?: number;
  onWidthChange?: (width: number) => void;
  onSaveWorksheet?: (activityType: ActivityType, data: WorksheetData) => Promise<void>;
}

const Sidebar = ({
  isSidebarOpen,
  closeSidebar: _closeSidebar,
  selectedActivity,
  onSelectActivity,
  setWorksheetData,
  setIsLoading,
  setError,
  isLoading,
  onAddToHistory,
  isExpanded = true,
  onOpenOCR: _onOpenOCR,
  onOpenCurriculum,
  onOpenReadingStudio,
  onOpenMathStudio,
  onOpenScreening,
  onOpenAssessment,
  onOpenSuperTurkce,
  onOpenInfographicStudio,
  onOpenActivityStudio,
  onOpenSinavStudyosu,
  onOpenMatSinavStudyosu,
  onOpenMatProblemStudyosu,
  onOpenAiOkumaStudio,
  onOpenSariKitapStudio,
  onOpenKelimeCumleStudio,
  onOpenFascicleStudio,
  onOpenHybridStudio,
  activeCurriculumSession,
  onSaveWorksheet,
}: SidebarProps) => {
  const [allActivities, setAllActivities] = useState<Activity[]>(ACTIVITIES);
  const [categories, setCategories] = useState<ActivityCategory[]>(ACTIVITY_CATEGORIES);
  const { canAccess, canAccessCategory, canAccessActivity } = useRBAC();
  const { activeStudent } = useStudentStore();

  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [lockedCategory, setLockedCategory] = useState<string | null>(null);
  const [popupRect, setPopupRect] = useState<DOMRect | null>(null);

  const popupTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const studioGroups = useMemo(() => {
    const callbackMap: Record<string, () => void> = {
      'assessment': () => typeof onOpenAssessment === 'function' && onOpenAssessment(),
      'screening': () => typeof onOpenScreening === 'function' && onOpenScreening(),
      'curriculum': () => typeof onOpenCurriculum === 'function' && onOpenCurriculum(),
      'ai-okuma-studio': () => typeof onOpenAiOkumaStudio === 'function' && onOpenAiOkumaStudio(),
      'reading': () => typeof onOpenReadingStudio === 'function' && onOpenReadingStudio(),
      'math': () => typeof onOpenMathStudio === 'function' && onOpenMathStudio(),
      'super-turkce': () => typeof onOpenSuperTurkce === 'function' && onOpenSuperTurkce(),
      'sinav-studyosu': () => typeof onOpenSinavStudyosu === 'function' && onOpenSinavStudyosu(),
      'mat-sinav-studyosu': () => typeof onOpenMatSinavStudyosu === 'function' && onOpenMatSinavStudyosu(),
      'mat-problem-studyosu': () => typeof onOpenMatProblemStudyosu === 'function' && onOpenMatProblemStudyosu(),
      'sari-kitap-studio': () => typeof onOpenSariKitapStudio === 'function' && onOpenSariKitapStudio(),
      'kelime-cumle-studio': () => typeof onOpenKelimeCumleStudio === 'function' && onOpenKelimeCumleStudio(),
      'fascicle-studio': () => typeof onOpenFascicleStudio === 'function' && onOpenFascicleStudio(),
      'activity-studio': () => typeof onOpenActivityStudio === 'function' && onOpenActivityStudio(),
      'infographic-studio': () => typeof onOpenInfographicStudio === 'function' && onOpenInfographicStudio(),
      'hybrid-studio': () => typeof onOpenHybridStudio === 'function' && onOpenHybridStudio(),
    };

    const idToModuleMap: Record<string, PermissionModule> = {
      'assessment': 'evaluation',
      'screening': 'screening',
      'curriculum': 'curriculum',
      'ai-okuma-studio': 'ai-okuma',
      'reading': 'reading-studio',
      'math': 'math-studio',
      'sinav-studyosu': 'sinav-studyosu',
      'mat-sinav-studyosu': 'math-studio',
      'mat-problem-studyosu': 'mat-problem-studyosu',
      'super-turkce': 'super-turkce',
      'activity-studio': 'activity-studio',
      'infographic-studio': 'infographic-studio',
      'sari-kitap-studio': 'sari-kitap',
      'kelime-cumle-studio': 'kelime-cumle',
      'fascicle-studio': 'fascicle-studio',
      'hybrid-studio': 'hybrid-studio',
    };

    return STUDIO_GROUPS.map(group => ({
      ...group,
      items: group.items
        .filter(item => {
          // If item.id is in map, check access. If not, allow (e.g. guide, tour)
          const module = idToModuleMap[item.id];
          if (module) return canAccess(module);
          return true;
        })
        .map(item => ({
          ...item,
          onClick: item.actionType === 'callback'
            ? callbackMap[item.id]
            : () => {
              if (item.eventName) {
                const event = new CustomEvent(item.eventName);
                window.dispatchEvent(event);
              }
            }
        } as StudioItem))
    })).filter(group => group.items.length > 0);
  }, [
    onOpenAssessment, onOpenScreening, onOpenCurriculum, onOpenReadingStudio, onOpenMathStudio,
    onOpenSuperTurkce, onOpenSinavStudyosu, onOpenMatSinavStudyosu,
    onOpenActivityStudio, onOpenInfographicStudio, onOpenSariKitapStudio,
    onOpenKelimeCumleStudio, onOpenFascicleStudio, onOpenHybridStudio
  ]);

  const handleCategoryMouseEnter = (categoryId: string, event: React.MouseEvent<HTMLButtonElement>) => {
    if (lockedCategory) return;
    if (popupTimeoutRef.current) clearTimeout(popupTimeoutRef.current);
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);

    const rect = event.currentTarget.getBoundingClientRect();
    popupTimeoutRef.current = setTimeout(() => {
      setPopupRect(rect);
      setHoveredCategory(categoryId);
    }, 100);
  };

  const handleCategoryMouseLeave = () => {
    if (lockedCategory) return;
    if (popupTimeoutRef.current) clearTimeout(popupTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => {
      setHoveredCategory(null);
    }, 400);
  };

  const handleCategoryClick = (categoryId: string, event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    if (lockedCategory === categoryId) {
      setLockedCategory(null);
      setHoveredCategory(null);
    } else {
      setPopupRect(rect);
      setLockedCategory(categoryId);
      setHoveredCategory(categoryId);
    }
  };

  const handleActivitySelect = (activityId: ActivityType) => {
    if (typeof onSelectActivity === 'function') {
      onSelectActivity(activityId);
    }
    setLockedCategory(null);
    setHoveredCategory(null);
  };

  const handleStudioClick = (item: StudioItem) => {
    if (item.onClick) item.onClick();
    setLockedCategory(null);
    setHoveredCategory(null);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as unknown as HTMLElement;
      if (
        (hoveredCategory || lockedCategory) &&
        !target.closest('.premium-popup-menu') &&
        !target.closest('.category-trigger-btn')
      ) {
        setLockedCategory(null);
        setHoveredCategory(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [hoveredCategory, lockedCategory]);

  useEffect(() => {
    const loadDynamicResources = async () => {
      try {
        const dynamicActs = await adminService.getAllActivities();
        const mergedActivities = [...ACTIVITIES];
        dynamicActs.forEach((da) => {
          if (!mergedActivities.find((ex) => ex.id === da.id)) {
            mergedActivities.push({
              id: da.id as unknown as ActivityType,
              title: da.title,
              description: da.description,
              icon: da.icon,
              defaultStyle: { columns: 1 },
            });
          }
        });
        setAllActivities(mergedActivities);
        setCategories((prev: ActivityCategory[]) =>
          prev.map((cat: ActivityCategory) => ({
            ...cat,
            activities: [
              ...new Set([
                ...cat.activities,
                ...dynamicActs.filter((da) => da.category === cat.id).map((da) => da.id as unknown as ActivityType),
              ]),
            ],
          }))
        );
      } catch  {
        logError('Dinamik kaynaklar yüklenemedi');
      }
    };
    loadDynamicResources();
  }, []);

  const handleGenerate = async (options: GeneratorOptions) => {
    if (!selectedActivity) return;
    setIsLoading(true);
    setWorksheetData(null);
    setError(null);

    // Otomatik Öğrenci Aktifleştirme (Active Student Awareness)
    const derivedStudentProfile = activeStudent
      ? {
          ...((options.studentProfile as Record<string, unknown>) || {}),
          ageGroup: (activeStudent as unknown as Record<string, unknown>).ageGroup,
          learningDisabilityProfile:
            (activeStudent as unknown as Record<string, unknown>).learningDisabilityProfile ||
            (activeStudent as unknown as Record<string, unknown>).diagnosis,
          grade: activeStudent.grade,
        }
      : options.studentProfile;
    const finalOptions = {
      ...options,
      studentContext: activeStudent || options.studentContext,
      ...(derivedStudentProfile ? { studentProfile: derivedStudentProfile } : {}),
    };

    try {
      let result: WorksheetData | null = null;
      if (String(selectedActivity).startsWith('dyn_')) {
        const dynamicAct = (await adminService.getAllActivities()).find(
          (a) => a.id === selectedActivity
        );
        if (dynamicAct?.engineConfig.baseBlueprint) {
          result = await generators.generateFromRichPrompt(
            selectedActivity,
            dynamicAct.engineConfig.baseBlueprint,
            finalOptions
          ) as unknown as WorksheetData;
        }
      }
      if (!result) {
        const response = await activityService.generate(
          selectedActivity,
          finalOptions,
          options.mode === 'ai' ? GeneratorMode.AI : GeneratorMode.OFFLINE
        );
        // response.data ApiResponse içindedir. Eğer bir array ise ve ilk eleman tekil bir worksheet objesiyse veya array ise düzgünce extract et.
        if (response && (response as Record<string, unknown>).success) {
          result = (response as Record<string, unknown>).data as WorksheetData;
        } else if (response && (response as Record<string, unknown>).data) {
          result = (response as Record<string, unknown>).data as WorksheetData;
        }
      }
      if (result) {
        // Eğer result [ [ {...} ] ] veya [ {...} ] şeklinde bir array ise ve içindekiler worksheet ise normalizasyon
        const finalWorksheetData = Array.isArray(result) && result.length === 1 && Array.isArray(result[0])
          ? result[0]
          : result;
        setWorksheetData(finalWorksheetData);
        onAddToHistory(selectedActivity, finalWorksheetData);
        statsService.incrementUsage(selectedActivity).catch(console.error);
        if (activeStudent && onSaveWorksheet) {
          onSaveWorksheet(selectedActivity, finalWorksheetData).catch(console.error);
        }
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsLoading(false);
    }
  };



  const categorizedActivities = useMemo(() => {
    return categories
      .filter((category: ActivityCategory) => canAccessCategory(category.id)) // Filter categories
      .map((category: ActivityCategory) => ({
        ...category,
        items: allActivities.filter((act: Activity) =>
          category.activities.includes(act.id) && canAccessActivity(act.id) // Filter activities
        ),
      }))
      .filter((c: { items: Activity[] }) => c.items.length > 0);
  }, [allActivities, categories, canAccessCategory, canAccessActivity]);

  const selectedActivityData = useMemo(
    () => (selectedActivity ? allActivities.find((a: Activity) => a.id === selectedActivity) : null),
    [selectedActivity, allActivities]
  );

  const activeCategory = hoveredCategory || lockedCategory;

  return (
    <>
      <aside
        style={{ width: isSidebarOpen ? '225px' : (isExpanded ? '100%' : '76px') }}
        className={`surface-sidebar fixed inset-y-0 left-0 z-[80] border-r border-[var(--border-color)] transition-all duration-500 ease-in-out flex flex-col h-full md:relative md:translate-x-0 font-['Lexend'] ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0 md:shadow-none'}`}
      >
        <div className="flex h-full flex-col overflow-hidden">
          {selectedActivity ? (
            selectedActivityData ? (
              <GeneratorView
                activity={selectedActivityData}
                onGenerate={handleGenerate}
                onBack={() => onSelectActivity(null)}
                isLoading={isLoading}
                activeCurriculumSession={activeCurriculumSession}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8">
                <BrandedLoadingAnimation size="small" title="Hazırlanıyor" messages={["Etkinlik yükleniyor..."]} />
              </div>
            )
          ) : (
            <nav className="flex-1 overflow-y-auto px-2 py-3 custom-scrollbar space-y-2">
              {/* Studios Section */}
              <div className="space-y-1">
                <span className="text-[8px] font-black uppercase tracking-[0.18em] block ml-2 text-[var(--text-muted)] opacity-50">Merkezi Birimler</span>
                <button
                  onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => handleCategoryMouseEnter('studios', e)}
                  onMouseLeave={handleCategoryMouseLeave}
                  onClick={(e: React.MouseEvent<HTMLButtonElement>) => handleCategoryClick('studios', e)}
                  className={`category-trigger-btn w-full group flex items-center ${isExpanded ? 'px-2.5 gap-2' : 'justify-center px-1.5'} py-2 rounded-xl transition-all duration-300 border border-transparent ${activeCategory === 'studios' ? 'bg-[var(--accent-color)] text-white shadow-md shadow-indigo-500/20' : 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-paper)] hover:border-[var(--accent-color)]/30'}`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-all duration-300 ${activeCategory === 'studios' ? 'bg-white/20 text-white' : 'bg-[var(--accent-color)] text-white shadow-sm group-hover:scale-105'}`}>
                    <i className="fa-solid fa-layer-group"></i>
                  </div>
                  {isExpanded && (
                    <div className="flex-1 flex flex-col items-start overflow-hidden">
                      <span className={`text-[10px] font-black transition-colors tracking-tight uppercase truncate ${activeCategory === 'studios' ? 'text-white' : 'text-[var(--text-primary)]'}`}>Stüdyolar</span>
                    </div>
                  )}
                  {isExpanded && activeCategory === 'studios' && <motion.div layoutId="active" className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
                </button>
              </div>

              {/* Categories Section */}
              <div className="space-y-1">
                <span className="text-[8px] font-black uppercase tracking-[0.18em] block ml-2 text-[var(--text-muted)] opacity-50">Aktivite Havuzu</span>
                <div className="space-y-1">
                  {categorizedActivities.map((category: ActivityCategory & { items: Activity[] }) => {
                    const isActive = activeCategory === category.id;
                    return (
                      <button
                        key={category.id}
                        onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => handleCategoryMouseEnter(category.id, e)}
                        onMouseLeave={handleCategoryMouseLeave}
                        onClick={(e: React.MouseEvent<HTMLButtonElement>) => handleCategoryClick(category.id, e)}
                        className={`category-trigger-btn w-full flex items-center ${isExpanded ? 'px-2.5 gap-2' : 'justify-center px-1.5'} py-2 rounded-xl transition-all duration-300 border border-transparent ${isActive ? 'bg-[var(--bg-secondary)] border-[var(--accent-color)]/30 shadow-sm' : 'hover:bg-[var(--bg-secondary)]'}`}
                      >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-all duration-300 bg-[var(--bg-paper)] border border-[var(--border-color)] ${isActive ? 'text-[var(--accent-color)] scale-105 shadow-md' : 'text-[var(--text-muted)] group-hover:bg-[var(--bg-paper)]'}`}>
                          <i className={category.icon}></i>
                        </div>
                        {isExpanded && (
                          <span className={`flex-1 text-left text-[10px] font-bold tracking-tight transition-colors uppercase ${isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
                            {category.title}
                          </span>
                        )}
                        {isExpanded && <i className={`fa-solid fa-chevron-right text-[8px] transition-transform duration-300 ${isActive ? 'rotate-90 text-[var(--accent-color)]' : 'opacity-20'}`}></i>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </nav>
          )}
        </div>
      </aside>

      {/* FLYOUT POPUPS PORTAL */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {activeCategory && popupRect && (
            <motion.div
              initial={{ opacity: 0, x: -20, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -20, scale: 0.95 }}
              className="premium-popup-menu fixed z-[1000] drop-shadow-[0_20px_50px_rgba(0,0,0,0.4)] font-['Lexend']"
              onMouseEnter={() => { if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current); }}
              onMouseLeave={handleCategoryMouseLeave}
              style={{
                top: Math.max(20, Math.min(window.innerHeight - 500, popupRect.top - 20)),
                left: popupRect.left + (isExpanded ? 260 : 85)
              }}
            >
              <div className="premium-popup-content surface-panel min-w-[240px] max-w-[280px] overflow-hidden rounded-2xl shadow-[0_15px_40px_rgba(0,0,0,0.5)] border border-[var(--border-color)]">
                <div className="px-3 pt-3 pb-1.5 border-b border-[var(--border-color)] mx-2">
                  <h3 className="text-[9px] font-black text-[var(--text-primary)] uppercase tracking-wider">{activeCategory === 'studios' ? 'Merkezi Stüdyolar' : categorizedActivities.find((c: { id: string }) => c.id === activeCategory)?.title}</h3>
                </div>

                <div className="max-h-[60vh] overflow-y-auto custom-scrollbar px-1 py-1 space-y-1">
                  {activeCategory === 'studios' ? (
                    studioGroups.map((group, gIdx: number) => (
                      <div key={gIdx} className="space-y-0.5">
                        <p className="px-2 pt-1 text-[7px] font-black text-[var(--accent-color)] uppercase tracking-tight opacity-70">{group.title}</p>
                        <div className="grid grid-cols-1 gap-0">
                          {group.items.map((item: StudioItem) => (
                            <button key={item.id} onClick={() => handleStudioClick(item)} className="w-full text-left px-2 py-1.5 rounded-lg flex items-center gap-2 transition-colors duration-200 group/studioFlyout hover:bg-[var(--bg-primary)]">
                              <i className={`fa-solid ${item.icon} text-[11px] opacity-70 group-hover/studioFlyout:opacity-100 transition-colors ${item.color}`}></i>
                              <span className="text-[10px] font-medium leading-tight text-[var(--text-secondary)] group-hover/studioFlyout:text-[11px] group-hover/studioFlyout:text-[var(--text-primary)] truncate transition-all duration-200">{item.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="grid grid-cols-1 gap-0">
                      {categorizedActivities.find((c: { id: string }) => c.id === activeCategory)?.items.map((act: Activity) => (
                        <button key={act.id} onClick={() => handleActivitySelect(act.id)} className="w-full text-left px-2 py-1.5 rounded-lg flex items-center gap-2 transition-colors duration-200 group/item hover:bg-[var(--bg-primary)]">
                          <i className={`fa-solid ${act.icon || 'fa-star'} text-[11px] text-[var(--accent-color)] opacity-70 group-hover/item:opacity-100 transition-colors`}></i>
                          <span className="text-[10px] font-medium leading-tight text-[var(--text-secondary)] group-hover/item:text-[11px] group-hover/item:text-[var(--text-primary)] truncate transition-all duration-200">{act.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {lockedCategory && (
                  <div className="px-2 pb-2 pt-1 text-center">
                    <button onClick={() => { setLockedCategory(null); setHoveredCategory(null); }} className="text-[8px] font-black text-[var(--text-muted)] hover:text-rose-500 uppercase tracking-widest transition-colors">KAPAT</button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

export default Sidebar;
