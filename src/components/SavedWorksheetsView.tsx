import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, ArrowLeft, Layers, Trash2, Eye, ChevronDown, Filter, FileText,
  Share2, AlertTriangle, ArrowUpDown,
  Calendar, Type, ExternalLink, Grid3X3, Sparkles, Printer, X, Download, Copy, BookPlus
} from 'lucide-react';
import { SavedWorksheet, SavedAssessment, Curriculum } from '../types';
import type { GeneratedActivity } from '../types/visionStudio';
import { getApprovedActivities } from '../services/visionStudio/activityRepository';
import { A4Page } from './VisionStudio/preview/PreviewStep';
import { useReactToPrint } from 'react-to-print';
import { ACTIVITIES, ACTIVITY_CATEGORIES } from '../constants';
import { useAuthStore } from '../store/useAuthStore';
import { useToastStore } from '../store/useToastStore';
import { useFascicleStore } from '../store/useFascicleStore';
import { useRBAC } from '../hooks/useRBAC';
import { worksheetService } from '../services/worksheetService';
import { assessmentService } from '../services/assessmentService';
import { curriculumService } from '../services/curriculumService';
import { printService } from '../utils/printService';
import { ShareModal } from './ShareModal';
import { FeedbackModal } from './FeedbackModal';
import { cn } from '../utils/tailwindUtils';

import { logError } from '../utils/logger.js';
interface SavedWorksheetsViewProps {
    onLoad: (item: SavedWorksheet | SavedAssessment | Curriculum) => void;
    onBack: () => void;
    targetUserId?: string;
}

const PAGE_SIZE = 12;

/** Kategori rengi: ACTIVITY_CATEGORIES kimliği + kitapçık */
const CATEGORY_ACCENT_DOT: Record<string, string> = {
  'visual-perception': 'bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.45)]',
  'reading-comprehension': 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.45)]',
  'reading-verbal': 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.45)]',
  'math-logic': 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.45)]',
  'social-history': 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.45)]',
  'spld-premium': 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.45)]',
  workbook: 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.45)]',
};

function categoryDotClass(id: string | undefined): string {
  if (!id) return 'bg-[var(--text-muted)] opacity-60';
  return CATEGORY_ACCENT_DOT[id] || 'bg-[var(--accent-color)] shadow-[0_0_8px_rgba(var(--accent-color-rgb,99,102,241),0.35)]';
}

function resolveWorksheetCategory(sheet: SavedWorksheet): (typeof ACTIVITY_CATEGORIES)[number] | undefined {
  const fromStored = ACTIVITY_CATEGORIES.find((c) => c.id === sheet.category?.id);
  if (fromStored) return fromStored;
  return ACTIVITY_CATEGORIES.find((c) =>
    (c.activities as unknown as readonly string[]).includes(sheet.activityType)
  );
}

function categoryGlowGradient(cid: string | undefined): string {
  switch (cid) {
    case 'math-logic':
      return 'from-blue-500/12 to-indigo-500/12';
    case 'reading-verbal':
      return 'from-sky-500/12 to-cyan-500/12';
    case 'reading-comprehension':
      return 'from-emerald-500/12 to-teal-500/12';
    case 'visual-perception':
      return 'from-violet-500/12 to-fuchsia-500/12';
    case 'social-history':
      return 'from-amber-500/12 to-orange-500/12';
    case 'spld-premium':
      return 'from-rose-500/12 to-purple-500/12';
    case 'workbook':
      return 'from-indigo-500/15 to-accent/15';
    default:
      return 'from-[var(--accent-color)]/10 to-transparent';
  }
}

// --- Premium UI (tema token'ları) ---

const GlassCard = ({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) => (
    <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        whileHover={{ y: onClick ? -4 : 0, transition: { duration: 0.18 } }}
        onClick={onClick}
        className={cn(
            'relative group overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] shadow-md backdrop-blur-sm transition-[box-shadow,border-color,background-color]',
            onClick &&
              'cursor-pointer hover:border-[var(--accent-color)]/30 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]/35',
            className,
        )}
    >
        {children}
    </motion.div>
);

interface MaterialCardProps {
    item: SavedWorksheet;
    onLoad: (item: SavedWorksheet) => void;
    onDelete?: (id: string) => void;
    onShare?: (item: SavedWorksheet) => void;
    onReport?: (item: SavedWorksheet) => void;
    onPrint?: (item: SavedWorksheet) => void;
    onDownloadPdf?: (item: SavedWorksheet) => void;
    onDuplicate?: (item: SavedWorksheet) => void;
    onAddToFascicle?: (item: SavedWorksheet) => void;
    isReadOnly: boolean;
    canDelete: boolean;
    canExport: boolean;
    canCreate: boolean;
}

const MaterialCard: React.FC<MaterialCardProps> = ({
    item,
    onLoad,
    onDelete,
    onShare,
    onReport,
    onPrint,
    onDownloadPdf,
    onDuplicate,
    onAddToFascicle,
    isReadOnly,
    canDelete,
    canExport,
    canCreate,
}) => {
    const [showActions, setShowActions] = useState(false);
    if (!item || !item.id) return null;
    
    const activityDef = ACTIVITIES.find(a => a.id === item.activityType);
    const categoryDef = resolveWorksheetCategory(item);
    const cid = item.category?.id === 'workbook' || item.activityType === 'WORKBOOK' ? 'workbook' : categoryDef?.id;

    const getGlowColor = () => categoryGlowGradient(cid);
    const iconFa = activityDef?.icon || item.icon || 'fa-solid fa-file-lines';
    const pageCount = Array.isArray(item.worksheetData) ? item.worksheetData.length : 1;

    const handleActionClick = (e: React.MouseEvent, action: () => void) => {
        e.stopPropagation();
        setShowActions(false);
        action();
    };

    return (
        <GlassCard className="h-64 flex flex-col p-5 group relative overflow-hidden transition-all duration-500 hover:shadow-2xl">
            {/* Arka Plan Glow Efekti */}
            <div className={cn('absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-[0.07] transition-opacity duration-500 pointer-events-none', getGlowColor())}></div>
            
            {/* Kart Üst Kısım */}
            <div className="relative z-10 flex justify-between items-start mb-4">
                <motion.div 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onLoad(item)}
                    className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--accent-color)] shadow-inner transition-all group-hover:border-[var(--accent-color)]/40 group-hover:shadow-[0_0_15px_rgba(var(--accent-rgb),0.2)]"
                >
                    <i className={cn(iconFa, 'text-xl leading-none')} aria-hidden />
                </motion.div>
                
                <div className="relative flex items-center gap-1.5">
                    {item.studentProfile?.grade && (
                        <span className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 py-0.5 text-[9px] font-bold text-[var(--text-secondary)]">
                            {item.studentProfile.grade}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setShowActions(!showActions); }}
                        aria-label="Materyal İşlemleri"
                        className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-[var(--text-muted)] transition-all hover:bg-[var(--bg-secondary)] hover:border-[var(--border-color)] hover:text-[var(--text-primary)]",
                            showActions && "bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] shadow-sm"
                        )}
                    >
                        <i className={`fa-solid ${showActions ? 'fa-xmark' : 'fa-ellipsis'} text-sm`}></i>
                    </button>

                    <AnimatePresence>
                        {showActions && (
                            <>
                                <motion.div 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="fixed inset-0 z-40 bg-black/5" 
                                    onClick={() => setShowActions(false)} 
                                />
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95, y: -10, x: 10 }}
                                    animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: -10, x: 10 }}
                                    className="absolute right-0 top-11 z-50 w-56 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)]/95 p-1.5 shadow-2xl backdrop-blur-2xl ring-1 ring-black/[0.05]"
                                >
                                    <div className="px-3 py-2 mb-1 border-b border-[var(--border-color)]/50">
                                        <p className="text-[9px] font-black uppercase tracking-[0.15em] text-[var(--text-muted)]">Materyal İşlemleri</p>
                                    </div>
                                    <button type="button" onClick={(e) => handleActionClick(e, () => onLoad(item))} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[11px] font-bold text-[var(--text-primary)] hover:bg-[var(--accent-muted)] hover:text-[var(--accent-color)] transition-all group/btn">
                                        <div className="w-6 h-6 rounded-lg bg-indigo-500/10 flex items-center justify-center group-hover/btn:bg-[var(--accent-color)] group-hover/btn:text-white transition-colors">
                                            <ExternalLink className="w-3.5 h-3.5" />
                                        </div>
                                        Stüdyoda Aç & Düzenle
                                    </button>
                                    {canExport && onPrint && (
                                        <button type="button" onClick={(e) => handleActionClick(e, () => onPrint(item))} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[11px] font-bold text-[var(--text-primary)] hover:bg-emerald-500/10 hover:text-emerald-600 transition-all group/btn">
                                            <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center group-hover/btn:bg-emerald-500 group-hover/btn:text-white transition-colors">
                                                <Printer className="w-3.5 h-3.5" />
                                            </div>
                                            Yazdır
                                        </button>
                                    )}
                                    {canExport && onDownloadPdf && (
                                        <button type="button" onClick={(e) => handleActionClick(e, () => onDownloadPdf(item))} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[11px] font-bold text-[var(--text-primary)] hover:bg-teal-500/10 hover:text-teal-600 transition-all group/btn">
                                            <div className="w-6 h-6 rounded-lg bg-teal-500/10 flex items-center justify-center group-hover/btn:bg-teal-500 group-hover/btn:text-white transition-colors">
                                                <Download className="w-3.5 h-3.5" />
                                            </div>
                                            PDF İndir
                                        </button>
                                    )}
                                    {!isReadOnly && canCreate && onAddToFascicle && (
                                        <button type="button" onClick={(e) => handleActionClick(e, () => onAddToFascicle(item))} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[11px] font-bold text-[var(--text-primary)] hover:bg-purple-500/10 hover:text-purple-600 transition-all group/btn">
                                            <div className="w-6 h-6 rounded-lg bg-purple-500/10 flex items-center justify-center group-hover/btn:bg-purple-500 group-hover/btn:text-white transition-colors">
                                                <BookPlus className="w-3.5 h-3.5" />
                                            </div>
                                            Fasiküle Ekle
                                        </button>
                                    )}
                                    {!isReadOnly && canCreate && onDuplicate && (
                                        <button type="button" onClick={(e) => handleActionClick(e, () => onDuplicate(item))} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[11px] font-bold text-[var(--text-primary)] hover:bg-amber-500/10 hover:text-amber-600 transition-all group/btn">
                                            <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center group-hover/btn:bg-amber-500 group-hover/btn:text-white transition-colors">
                                                <Copy className="w-3.5 h-3.5" />
                                            </div>
                                            Çoğalt (Kopyala)
                                        </button>
                                    )}
                                    {!isReadOnly && onShare && (
                                        <button type="button" onClick={(e) => handleActionClick(e, () => onShare(item))} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[11px] font-bold text-[var(--text-primary)] hover:bg-sky-500/10 hover:text-sky-600 transition-all group/btn">
                                            <div className="w-6 h-6 rounded-lg bg-sky-500/10 flex items-center justify-center group-hover/btn:bg-sky-500 group-hover/btn:text-white transition-colors">
                                                <Share2 className="w-3.5 h-3.5" />
                                            </div>
                                            Paylaş (Link/Kişi)
                                        </button>
                                    )}
                                    <div className="my-1 h-px bg-[var(--border-color)]/60" />
                                    {onReport && (
                                        <button type="button" onClick={(e) => handleActionClick(e, () => onReport(item))} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[11px] font-bold text-amber-600 hover:bg-amber-500/10 transition-all group/btn">
                                            <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center group-hover/btn:bg-amber-500 group-hover/btn:text-white transition-colors">
                                                <AlertTriangle className="w-3.5 h-3.5" />
                                            </div>
                                            Sorun Bildir
                                        </button>
                                    )}
                                    {!isReadOnly && canDelete && onDelete && (
                                        <button type="button" onClick={(e) => handleActionClick(e, () => onDelete(item.id))} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[11px] font-bold text-rose-600 hover:bg-rose-500/10 transition-all group/btn">
                                            <div className="w-6 h-6 rounded-lg bg-rose-500/10 flex items-center justify-center group-hover/btn:bg-rose-500 group-hover/btn:text-white transition-colors">
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </div>
                                            Arşivden Kaldır
                                        </button>
                                    )}
                                </motion.div>
                            </>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <div 
                onClick={() => onLoad(item)}
                className="relative z-10 flex flex-1 flex-col cursor-pointer"
            >
                <div className="flex items-center gap-2 mb-1.5">
                    <span className={cn('h-1.5 w-1.5 rounded-full', categoryDotClass(cid))}></span>
                    <span className="font-lexend text-[9px] font-black uppercase tracking-[0.18em] text-[var(--accent-color)] opacity-85 truncate">
                        {item.category?.id === 'workbook' || item.activityType === 'WORKBOOK'
                        ? 'Çalışma Kitapçığı'
                        : categoryDef?.title || item.category?.title || 'Genel materyal'}
                    </span>
                    {item.activityType && (
                      <span className="ml-auto flex items-center gap-1 rounded-lg border border-[var(--accent-color)]/15 bg-[var(--accent-muted)] px-2 py-0.5 text-[8px] font-bold text-[var(--accent-color)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <ExternalLink className="h-2.5 w-2.5" />
                        Aç
                      </span>
                    )}
                </div>
                <h3 className="font-lexend mb-1.5 line-clamp-2 text-[15px] font-black leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent-color)] transition-colors">
                    {item.name}
                </h3>
                {activityDef?.title && (
                    <p className="text-[10px] font-semibold text-[var(--text-muted)] truncate mb-1">
                        {activityDef.title}
                    </p>
                )}
                
                <div className="font-lexend mt-auto pt-3 border-t border-[var(--border-color)]/40 flex items-center justify-between text-[10px] font-bold text-[var(--text-muted)]">
                    <div className="flex items-center gap-1.5 bg-[var(--bg-secondary)]/50 px-2.5 py-1 rounded-full border border-[var(--border-color)]/30">
                        <i className="fa-regular fa-calendar-check opacity-70"></i>
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }) : '—'}
                    </div>
                    
                    <div className="flex items-center gap-1.5">
                        <i className="fa-solid fa-file-invoice opacity-50"></i>
                        <span>{pageCount} Sayfa</span>
                    </div>

                    <div className="flex items-center gap-1 text-emerald-500">
                        <i className="fa-solid fa-cloud-arrow-up opacity-70"></i>
                        <span>Bulutta</span>
                    </div>
                </div>
            </div>
        </GlassCard>
    );
};

interface ReportCardProps {
    item: SavedAssessment;
    onLoad: (item: SavedAssessment) => void;
    onDelete?: (id: string) => void;
    isReadOnly: boolean;
    canDelete: boolean;
}

const ReportCard: React.FC<ReportCardProps> = ({ item, onLoad, onDelete, isReadOnly, canDelete }) => {
    if (!item || !item.id) return null;
    return (
        <GlassCard className="flex h-72 cursor-default flex-col p-6 hover:translate-y-0">
            <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-violet-500 via-[var(--accent-color)] to-indigo-500 opacity-90" />
            
            <div className="mb-4 flex items-start justify-between">
                <div className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-primary)]">
                    <i className="fa-solid fa-clipboard-list text-xl text-[var(--accent-color)] mb-0.5"></i>
                    <span className="text-[9px] font-black uppercase tracking-tighter text-[var(--text-muted)]">Rapor</span>
                </div>
                {!isReadOnly && canDelete && onDelete && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                      className="rounded-lg p-2 text-[var(--text-muted)] transition-colors hover:bg-red-500/10 hover:text-red-500"
                      aria-label="Sil"
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                )}
            </div>

            <div className="flex-1">
                <h3 className="font-lexend mb-1 text-xl font-bold text-[var(--text-primary)]">{item.studentName}</h3>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                    <span className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">{item.grade}</span>
                    <span className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">{item.age} yaş</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-center">
                        <span className="mb-1 block text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Tarih</span>
                        <span className="text-xs font-bold text-[var(--text-primary)]">{item.createdAt ? new Date(item.createdAt).toLocaleDateString('tr-TR') : '—'}</span>
                    </div>
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3 text-center dark:bg-emerald-500/12">
                        <span className="mb-1 block text-[9px] font-bold uppercase tracking-widest text-emerald-600/70 dark:text-emerald-400/70">Durum</span>
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Kayıtlı</span>
                    </div>
                </div>
            </div>

            <button
                type="button"
                onClick={() => onLoad(item)}
                className="font-lexend mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] py-2.5 text-xs font-bold text-[var(--text-primary)] transition-all hover:border-[var(--accent-color)]/35 hover:bg-[var(--accent-muted)]"
            >
                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden /> Raporu aç
            </button>
        </GlassCard>
    );
};

interface PlanCardProps {
    item: Curriculum;
    onLoad: (item: Curriculum) => void;
    onDelete?: (id: string) => void;
    isReadOnly: boolean;
    canDelete: boolean;
}

const PlanCard: React.FC<PlanCardProps> = ({ item, onLoad, onDelete, isReadOnly, canDelete }) => {
    if (!item || !item.id) return null;
    return (
        <GlassCard onClick={() => onLoad(item)} className="relative flex h-64 flex-col overflow-hidden p-6">
            <div className="absolute -right-4 -top-4 p-8 text-[var(--accent-color)] opacity-[0.07]">
                <i className="fa-solid fa-user-graduate text-[120px]"></i>
            </div>

            <div className="relative z-10 flex flex-1 flex-col">
                <div className="mb-4 flex items-center justify-between">
                    <div className="rounded-lg border border-[var(--accent-color)]/25 bg-[var(--accent-muted)] px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[var(--accent-color)]">
                        {item.durationDays} günlük plan
                    </div>
                    {!isReadOnly && canDelete && onDelete && (
                         <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-red-500/10 hover:text-red-500"
                            aria-label="Sil"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    )}
                </div>

                <h3 className="font-lexend mb-1 text-2xl font-black text-[var(--text-primary)]">{item.studentName}</h3>
                <p className="font-lexend mb-6 line-clamp-2 text-sm text-[var(--text-secondary)]">{item.note || 'Özel eğitim ve gelişim planı.'}</p>

                <div className="mt-auto flex items-center justify-between text-[var(--text-muted)]">
                    <div className="flex items-center gap-2">
                        <i className="fa-solid fa-check-to-slot text-[var(--accent-color)]"></i>
                        <span className="text-xs font-bold text-[var(--text-secondary)]">{item.goals?.length || 0} hedef</span>
                    </div>
                    <span className="font-mono text-[10px] opacity-80">
                         {item.createdAt ? new Date(item.createdAt).toLocaleDateString('tr-TR') : '—'}
                    </span>
                </div>
            </div>
        </GlassCard>
    );
};

const VISION_CATEGORIES = [
  { id: 'all', title: 'Tüm Vision Etkinlikleri' },
  { id: 'matematik', title: 'Matematik' },
  { id: 'turkce', title: 'Türkçe' },
  { id: 'fen', title: 'Fen Bilimleri' },
  { id: 'sosyal', title: 'Sosyal Bilgiler' },
  { id: 'ingilizce', title: 'İngilizce' },
  { id: 'diger', title: 'Diğer' },
];

const VisionModalViewer: React.FC<{
  activity: GeneratedActivity | null;
  isOpen: boolean;
  onClose: () => void;
}> = ({ activity, isOpen, onClose }) => {
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: activity?.title || 'Vision_Etkinlik',
  });

  if (!isOpen || !activity) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-3xl border border-[var(--border-color)] bg-[var(--bg-paper)] shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4 bg-[var(--bg-secondary)]/60">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-indigo-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-indigo-500">Vision Etkinliği</span>
              <span className="text-xs text-[var(--text-muted)] font-medium">· {activity.grade} · {activity.subject}</span>
            </div>
            <h3 className="font-lexend text-base font-bold text-[var(--text-primary)] mt-0.5">{activity.title}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAnswerKey(!showAnswerKey)}
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-bold transition-all",
                showAnswerKey ? "border-amber-400 bg-amber-500/10 text-amber-500" : "border-[var(--border-color)] text-[var(--text-muted)] hover:bg-[var(--bg-secondary)]"
              )}
            >
              {showAnswerKey ? '🔑 Cevaplar Açık' : '🔑 Cevap Anahtarı'}
            </button>
            <button
              onClick={() => handlePrint()}
              className="flex items-center gap-1.5 rounded-xl bg-[var(--accent-color)] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-90"
            >
              <Printer className="h-3.5 w-3.5" /> Yazdır / PDF
            </button>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="custom-scrollbar flex-1 overflow-y-auto p-6 bg-slate-100 dark:bg-slate-900/60 flex justify-center">
          <div className="shadow-xl rounded-sm">
            <A4Page
              ref={printRef}
              activity={activity}
              showAnswerKey={showAnswerKey}
              isEditMode={false}
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const VisionMaterialCard: React.FC<{
  item: GeneratedActivity;
  onPreview: (item: GeneratedActivity) => void;
}> = ({ item, onPreview }) => {
  if (!item || !item.id) return null;

  return (
    <GlassCard className="h-64 flex flex-col p-5 group relative overflow-hidden transition-all duration-500 hover:shadow-2xl">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      <div className="relative z-10 flex justify-between items-start mb-3">
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onPreview(item)}
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-500 shadow-inner"
        >
          <Sparkles className="h-6 w-6" />
        </motion.div>

        <div className="flex items-center gap-1.5">
          <span className={cn(
            "rounded-lg px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
            item.difficulty === 'kolay' ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/20' :
            item.difficulty === 'orta' ? 'bg-amber-500/15 text-amber-500 border border-amber-500/20' :
            'bg-rose-500/15 text-rose-500 border border-rose-500/20'
          )}>
            {item.difficulty}
          </span>
          <span className="rounded-lg bg-[var(--bg-secondary)] px-2 py-0.5 text-[9px] font-bold text-[var(--text-secondary)] border border-[var(--border-color)]">
            {item.grade}
          </span>
        </div>
      </div>

      <div onClick={() => onPreview(item)} className="relative z-10 flex flex-1 flex-col cursor-pointer">
        <div className="flex items-center gap-2 mb-1">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]"></span>
          <span className="font-lexend text-[9px] font-black uppercase tracking-[0.18em] text-indigo-500">
            {item.subject} · {item.category}
          </span>
        </div>

        <h3 className="font-lexend mb-1 line-clamp-2 text-[14px] font-black leading-snug text-[var(--text-primary)] group-hover:text-indigo-500 transition-colors">
          {item.title}
        </h3>

        {item.pedagogicalNote && (
          <p className="line-clamp-2 text-[11px] text-[var(--text-muted)] italic leading-relaxed">
            {item.pedagogicalNote}
          </p>
        )}

        <div className="font-lexend mt-auto pt-3 border-t border-[var(--border-color)]/40 flex items-center justify-between text-[10px] font-bold text-[var(--text-muted)]">
          <div className="flex items-center gap-1.5 bg-[var(--bg-secondary)]/50 px-2.5 py-1 rounded-full border border-[var(--border-color)]/30">
            <Calendar className="h-3 w-3 opacity-70" />
            {item.createdAt ? new Date(item.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }) : '—'}
          </div>

          <div className="flex items-center gap-1 text-indigo-500 font-semibold group-hover:translate-x-0.5 transition-transform">
            <Eye className="h-3.5 w-3.5" />
            <span>İncele / Yazdır</span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
};

// --- Main View ---

// --- Premium Confirm Dialog ---
const ConfirmDialog = ({ isOpen, title, message, onConfirm, onCancel, confirmLabel = 'Sil', isDestructive = true }: {
  isOpen: boolean; title: string; message: string; onConfirm: () => void; onCancel: () => void;
  confirmLabel?: string; isDestructive?: boolean;
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={onCancel}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-6 shadow-2xl"
      >
        <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h3 className="mb-1 text-lg font-bold text-[var(--text-primary)]">{title}</h3>
        <p className="mb-6 text-sm text-[var(--text-secondary)]">{message}</p>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} className="rounded-xl border border-[var(--border-color)] px-5 py-2.5 text-xs font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-secondary)]">
            İptal
          </button>
          <button onClick={onConfirm} className="rounded-xl bg-rose-500 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-rose-600">
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export const SavedWorksheetsView: React.FC<SavedWorksheetsViewProps> = ({ onLoad, onBack, targetUserId }) => {
    const toast = useToastStore();
    const { user } = useAuthStore();
    const { hasPermission } = useRBAC();
    const canDelete = hasPermission('archive', 'delete');
    const canExport = hasPermission('archive', 'export');
    const canCreate = hasPermission('archive', 'create');
    const [activeTab, setActiveTab] = useState<'materials' | 'reports' | 'plans' | 'vision'>('materials');
    const [activeCategory, setActiveCategory] = useState<string>('all');

    const [worksheets, setWorksheets] = useState<SavedWorksheet[]>([]);
    const [assessments, setAssessments] = useState<SavedAssessment[]>([]);
    const [plans, setPlans] = useState<Curriculum[]>([]);
    const [visionActivities, setVisionActivities] = useState<GeneratedActivity[]>([]);
    const [selectedVisionActivity, setSelectedVisionActivity] = useState<GeneratedActivity | null>(null);
    const [materialsTotal, setMaterialsTotal] = useState(0);
    const [tabCounts, setTabCounts] = useState({
        materials: 0,
        reports: 0,
        plans: 0,
        vision: 0,
    });

    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [filterLoading, setFilterLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [sortBy, setSortBy] = useState<'date' | 'name'>('date');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
    const [confirmDelete, setConfirmDelete] = useState<{ id: string; type: 'materials' | 'reports' | 'plans' } | null>(null);

    const [shareModal, setShareModal] = useState<{ isOpen: boolean; item: SavedWorksheet | null }>({ isOpen: false, item: null });
    const [feedbackModal, setFeedbackModal] = useState<{ isOpen: boolean; item: SavedWorksheet | null }>({ isOpen: false, item: null });

    const effectiveUserId = targetUserId || user?.id;
    const isReadOnly = !!targetUserId && targetUserId !== user?.id;

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
            setPage(0);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Tüm sekmelerin gerçek sayılarını ilk yüklemede paralel çek
    useEffect(() => {
        if (!effectiveUserId) return;
        let cancelled = false;
        Promise.allSettled([
            worksheetService.getUserWorksheets(effectiveUserId, 0, 1, 'all'),
            assessmentService.getUserAssessments(effectiveUserId),
            curriculumService.getUserCurriculums(effectiveUserId),
            getApprovedActivities(),
        ]).then(([wsRes, asRes, plRes, visRes]) => {
            if (cancelled) return;
            setTabCounts({
                materials: wsRes.status === 'fulfilled' ? wsRes.value.total : 0,
                reports: asRes.status === 'fulfilled' ? asRes.value.length : 0,
                plans: plRes.status === 'fulfilled' ? plRes.value.length : 0,
                vision: visRes.status === 'fulfilled' ? visRes.value.length : 0,
            });
        });
        return () => {
            cancelled = true;
        };
    }, [effectiveUserId]);

    useEffect(() => {
        if (effectiveUserId) {
            setPage(0);
            loadData(0);
        }
        else setLoading(false);
    }, [effectiveUserId, activeTab, debouncedSearchQuery, activeCategory]);

    const loadData = async (pageNum: number) => {
        if (pageNum === 0) {
            setLoading(true);
            if (page > 0 || worksheets.length > 0) setFilterLoading(true);
        }
        else setLoadingMore(true);

        try {
            if (activeTab === 'materials') {
                const wsData = await worksheetService.getUserWorksheets(effectiveUserId!, pageNum, PAGE_SIZE, activeCategory);
                if (pageNum === 0) {
                    setWorksheets(wsData.items);
                    setMaterialsTotal(wsData.total);
                    if (activeCategory === 'all') {
                        setTabCounts(prev => ({ ...prev, materials: wsData.total }));
                    }
                }
                else setWorksheets(prev => [...prev, ...wsData.items]);
                setHasMore((pageNum + 1) * PAGE_SIZE < wsData.total);
            } else if (activeTab === 'reports') {
                const asData = await assessmentService.getUserAssessments(effectiveUserId!);
                setAssessments(asData);
                setTabCounts(prev => ({ ...prev, reports: asData.length }));
                setHasMore(false);
            } else if (activeTab === 'plans') {
                const plData = await curriculumService.getUserCurriculums(effectiveUserId!);
                setPlans(plData);
                setTabCounts(prev => ({ ...prev, plans: plData.length }));
                setHasMore(false);
            } else if (activeTab === 'vision') {
                const visionData = await getApprovedActivities(
                    activeCategory === 'all' ? undefined : activeCategory
                );
                setVisionActivities(visionData);
                if (activeCategory === 'all') {
                    setTabCounts(prev => ({ ...prev, vision: visionData.length }));
                }
                setHasMore(false);
            }
        } catch (e: unknown) {
            logError(e instanceof Error ? e : String(e));
        } finally {
            setLoading(false);
            setLoadingMore(false);
            setFilterLoading(false);
        }
    };

    const handleLoadMore = () => {
        const nextPage = page + 1;
        setPage(nextPage);
        loadData(nextPage);
    };

    const handleDeleteConfirm = async () => {
        if (!confirmDelete || isReadOnly) return;
        const { id, type } = confirmDelete;
        setConfirmDelete(null);
        try {
            if (type === 'materials') {
                if (!effectiveUserId) return;
                await worksheetService.deleteWorksheet(id, effectiveUserId);
                setWorksheets(prev => prev.filter(i => i.id !== id));
                setMaterialsTotal(prev => Math.max(0, prev - 1));
            } else if (type === 'plans') {
                await curriculumService.deleteCurriculum(id);
                setPlans(prev => prev.filter(i => i.id !== id));
            } else if (type === 'reports') {
                if (!effectiveUserId) return;
                await assessmentService.deleteAssessment(id, effectiveUserId);
                setAssessments(prev => prev.filter(i => i.id !== id));
            }
            toast.success('Öğe kaldırıldı.');
        } catch (_e: unknown) {
            const msg =
                typeof _e === 'object' && _e !== null && 'message' in _e
                    ? String((_e as { message?: string }).message)
                    : 'Silme sırasında hata oluştu.';
            toast.error(msg);
        }
    };

    const handlePrintOrDownload = (item: SavedWorksheet, action: 'print' | 'download') => {
        onLoad(item);
        toast.info(action === 'download' ? 'PDF hazırlanıyor...' : 'Yazdırma önizlemesi hazırlanıyor...');
        setTimeout(() => {
            const targetSelector = '#print-container, #print-target, #worksheet-preview-root, .worksheet-page, #math-canvas-container .math-canvas-page, #sinav-print-target, #mat-sinav-print-inner';
            printService.generatePdf(targetSelector, item.name || 'bdmind_Materyal', { action }).catch((err) => {
                logError(err instanceof Error ? err : String(err));
            });
        }, 900);
    };

    const handleDuplicateWorksheet = async (item: SavedWorksheet) => {
        if (!user || isReadOnly) return;
        try {
            const cloned = await worksheetService.duplicateWorksheet(item.id, user.id);
            setWorksheets(prev => [cloned, ...prev]);
            setMaterialsTotal(prev => prev + 1);
            toast.success(`"${cloned.name}" arşivinize kopyalandı.`);
        } catch (err) {
            logError(err instanceof Error ? err : String(err));
            toast.error('Materyal kopyalanırken bir hata oluştu.');
        }
    };

    const handleAddToFascicle = (item: SavedWorksheet) => {
        const { addItem, items } = useFascicleStore.getState();
        addItem({
            id: crypto.randomUUID(),
            type: item.activityType,
            difficulty: 'Orta',
            pageCount: Array.isArray(item.worksheetData) ? item.worksheetData.length : 1,
            order: items.length,
            content: item.worksheetData,
        });
        toast.success(`"${item.name}" Fasikül & Kitapçık stüdyosuna eklendi!`);
    };

    const filteredItems = useMemo(() => {
        const query = debouncedSearchQuery.toLowerCase();
        const dir = sortDir === 'desc' ? -1 : 1;
        type SortableItem = { createdAt?: string; name?: string; studentName?: string; title?: string };
        const sortFn = <T extends SortableItem>(arr: T[]): T[] =>
            [...arr].sort((a, b) => {
                const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                const nameA = (a.name || a.studentName || a.title || '').toLowerCase();
                const nameB = (b.name || b.studentName || b.title || '').toLowerCase();
                if (sortBy === 'date') return (dateA - dateB) * dir;
                return nameA.localeCompare(nameB) * dir;
            });

        if (activeTab === 'materials') {
            return sortFn(worksheets.filter(item => item && (item.name || '').toLowerCase().includes(query)));
        }
        if (activeTab === 'reports') {
            return sortFn(assessments.filter(item => item && (item.studentName || '').toLowerCase().includes(query)));
        }
        if (activeTab === 'plans') {
            return sortFn(plans.filter(item => item && (item.studentName || '').toLowerCase().includes(query)));
        }
        return sortFn(
            visionActivities.filter(item => item && `${item.title || ''} ${item.subject || ''}`.toLowerCase().includes(query))
        );
    }, [activeTab, debouncedSearchQuery, worksheets, assessments, plans, visionActivities, sortBy, sortDir]);

    const tabs = [
        { id: 'materials' as const, label: 'Materyaller', icon: Layers, count: tabCounts.materials || materialsTotal },
        { id: 'reports' as const, label: 'Raporlar', icon: FileText, count: tabCounts.reports || assessments.length },
        { id: 'plans' as const, label: 'Eğitim Planları', icon: Grid3X3, count: tabCounts.plans || plans.length },
        { id: 'vision' as const, label: 'Vision Etkinlikleri', icon: Sparkles, count: tabCounts.vision || visionActivities.length },
    ];

    if (!effectiveUserId && !loading) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-4 bg-[var(--bg-primary)] px-8 font-lexend">
                <i className="fa-solid fa-folder-open text-6xl text-[var(--text-muted)] opacity-30"></i>
                <h2 className="text-center text-lg font-black text-[var(--text-primary)]">Dijital arşivi görüntülemek için giriş yapın</h2>
                <p className="max-w-md text-center text-sm text-[var(--text-secondary)]">
                    Materyaller, değerlendirme raporları ve eğitim planlarınız hesabınıza güvenli şekilde bağlanır.
                </p>
                <button
                    type="button"
                    onClick={onBack}
                    className="mt-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] px-6 py-2 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-color)]/40"
                >
                    Ana görünüme dön
                </button>
            </div>
        );
    }

    return (
        <div className="relative flex h-full overflow-hidden bg-[var(--bg-primary)] font-lexend text-[var(--text-primary)]">
            <div className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-[var(--accent-color)]/[0.06] blur-[100px]" />
            <div className="pointer-events-none absolute -bottom-40 -left-32 h-[400px] w-[400px] rounded-full bg-indigo-500/[0.05] blur-[100px]" />

            <div className="relative z-10 flex w-[min(22rem,100%)] shrink-0 flex-col border-r border-[var(--border-color)] bg-[var(--bg-secondary)]/75 p-5 backdrop-blur-xl md:w-80 md:p-6">
                <div className="mb-8 flex items-center gap-4">
                    <button
                        type="button"
                        onClick={onBack}
                        className="group flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] shadow-sm transition-colors hover:border-[var(--accent-color)]/35"
                        aria-label="Geri"
                    >
                        <ArrowLeft className="h-5 w-5 text-[var(--text-muted)] transition-transform group-hover:-translate-x-0.5" />
                    </button>
                    <div>
                        <h2 className="text-xl font-black tracking-tight text-[var(--text-primary)] md:text-2xl">Dijital arşiv</h2>
                        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent-color)] opacity-85">Materyal · rapor · plan</p>
                    </div>
                </div>

                <div className="mb-8 space-y-2">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => { setActiveTab(tab.id); setActiveCategory('all'); }}
                            className={cn(
                                'flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold transition-all',
                                activeTab === tab.id
                                    ? 'border-[var(--accent-color)]/35 bg-[var(--accent-muted)] text-[var(--accent-color)] shadow-md'
                                    : 'border-transparent text-[var(--text-muted)] hover:border-[var(--border-color)] hover:bg-[var(--bg-paper)] hover:text-[var(--text-secondary)]',
                            )}
                        >
                            <div className="flex items-center gap-3">
                                <tab.icon className={cn('h-4 w-4 shrink-0', activeTab === tab.id ? 'text-[var(--accent-color)]' : 'opacity-50')} aria-hidden />
                                <span>{tab.label}</span>
                            </div>
                                {tab.count > 0 ? (
                                    <span
                                        className={cn(
                                            'rounded-md px-2 py-0.5 text-[10px] font-black tabular-nums',
                                            activeTab === tab.id
                                                ? 'bg-[var(--accent-color)]/15 text-[var(--accent-color)]'
                                                : 'bg-[var(--bg-paper)] text-[var(--text-muted)]',
                                        )}
                                    >
                                        {tab.count}
                                    </span>
                                ) : (
                                    <span className="text-[10px] font-bold tabular-nums text-[var(--text-muted)] opacity-60">0</span>
                                )}
                        </button>
                    ))}
                </div>

                {activeTab === 'materials' && (
                    <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-[var(--border-color)] pt-6">
                        <div className="mb-4 flex items-center justify-between px-2">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)]">İçerik kategorileri</h4>
                            <Filter className="h-3.5 w-3.5 text-[var(--text-muted)] opacity-70" aria-hidden />
                        </div>
                        <div className="custom-scrollbar flex flex-1 flex-col space-y-1 overflow-y-auto pb-6 pr-1">
                            <button
                                type="button"
                                onClick={() => setActiveCategory('all')}
                                className={cn(
                                    'w-full rounded-xl border px-4 py-2.5 text-left text-xs transition-all',
                                    activeCategory === 'all'
                                        ? 'border-[var(--accent-color)]/40 bg-[var(--accent-muted)] font-bold text-[var(--accent-color)] shadow-sm'
                                        : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-paper)] hover:text-[var(--text-secondary)]',
                                )}
                            >
                                Tüm materyaller
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveCategory('workbook')}
                                className={cn(
                                    'flex w-full items-center gap-3 rounded-xl border border-transparent px-4 py-2.5 text-left text-xs transition-all',
                                    activeCategory === 'workbook'
                                        ? 'border-[var(--accent-color)]/40 bg-[var(--accent-muted)] font-bold text-[var(--accent-color)] shadow-sm'
                                        : 'text-[var(--text-muted)] hover:bg-[var(--bg-paper)] hover:text-[var(--text-secondary)]',
                                )}
                            >
                                <div className={cn('h-2 w-2 shrink-0 rounded-full', categoryDotClass('workbook'))} aria-hidden />
                                <i className="fa-solid fa-book-journal-whills text-xs opacity-70"></i>
                                <span className="truncate">Çalışma kitapçığı</span>
                            </button>
                            {ACTIVITY_CATEGORIES.map((cat) => (
                                <button
                                    type="button"
                                    key={cat.id}
                                    onClick={() => setActiveCategory(cat.id)}
                                    className={cn(
                                        'flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-xs transition-all',
                                        activeCategory === cat.id
                                            ? 'border-[var(--accent-color)]/40 bg-[var(--accent-muted)] font-bold text-[var(--accent-color)] shadow-sm'
                                            : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-paper)] hover:text-[var(--text-secondary)]',
                                    )}
                                >
                                    <div className={cn('h-2 w-2 shrink-0 rounded-full', categoryDotClass(cat.id))} aria-hidden />
                                    <span className="truncate">{cat.title}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'vision' && (
                    <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-[var(--border-color)] pt-6">
                        <div className="mb-4 flex items-center justify-between px-2">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)]">Vision kategorileri</h4>
                            <Sparkles className="h-3.5 w-3.5 text-indigo-500 opacity-80" aria-hidden />
                        </div>
                        <div className="custom-scrollbar flex flex-1 flex-col space-y-1 overflow-y-auto pb-6 pr-1">
                            {VISION_CATEGORIES.map((cat) => (
                                <button
                                    type="button"
                                    key={cat.id}
                                    onClick={() => setActiveCategory(cat.id)}
                                    className={cn(
                                        'w-full rounded-xl border px-4 py-2.5 text-left text-xs transition-all',
                                        activeCategory === cat.id
                                            ? 'border-indigo-500/40 bg-indigo-500/10 font-bold text-indigo-500 shadow-sm'
                                            : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-paper)] hover:text-[var(--text-secondary)]',
                                    )}
                                >
                                    {cat.title}
                                </button>
                            ))}
                        </div>
                        <p className="px-3 pb-2 text-[10px] leading-relaxed text-[var(--text-muted)] opacity-80">
                            Yalnızca yönetici onayından geçmiş etkinlikler listelenir.
                        </p>
                    </div>
                )}
            </div>

            <div className="relative z-10 flex min-w-0 flex-1 flex-col bg-[var(--bg-primary)]">
                <div className="flex flex-col justify-between gap-6 p-6 pb-4 md:flex-row md:items-end md:p-8 md:pb-4">
                    <div className="min-w-0">
                        <p className="mb-1 font-lexend text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent-color)] opacity-90">
                            {activeTab === 'materials' && activeCategory !== 'all'
                                ? activeCategory === 'workbook'
                                  ? 'Çalışma kitapçığı'
                                  : ACTIVITY_CATEGORIES.find((c) => c.id === activeCategory)?.title || 'Filtrelenmiş'
                                : 'Tüm kayıtlar'}
                        </p>
                        <div className="flex flex-wrap items-baseline gap-3">
                            <h1 className="font-lexend text-3xl font-black tracking-tight text-[var(--text-primary)] md:text-4xl">
                                {activeTab === 'materials' ? 'Materyaller' : activeTab === 'vision' ? 'Vision Etkinlikleri' : activeTab === 'reports' ? 'Raporlar' : 'Eğitim planları'}
                            </h1>
                            <span className="text-lg font-bold tabular-nums text-[var(--accent-color)] opacity-80">
                                {filteredItems.length}
                                {activeTab === 'materials' && materialsTotal > 0 && searchQuery.trim() === ''
                                    ? ` / ${materialsTotal}`
                                    : ''}
                            </span>
                        </div>
                    </div>

                    <div className="group relative w-full max-w-md">
                        <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-[var(--accent-color)]/15 to-indigo-500/15 opacity-40 blur transition-opacity duration-300 group-focus-within:opacity-80" />
                        <div className="relative flex items-center overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] shadow-sm transition-[border-color] focus-within:border-[var(--accent-color)]/35">
                            <Search className="ml-4 h-5 w-5 shrink-0 text-[var(--text-muted)] transition-colors group-focus-within:text-[var(--accent-color)]" aria-hidden />
                            <input
                                type="search"
                                placeholder={`${activeTab === 'materials' ? 'Materyal adı' : activeTab === 'vision' ? 'Etkinlik veya ders' : 'Öğrenci'} ara…`}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="font-lexend w-full border-none bg-transparent py-3.5 pl-3 pr-4 text-sm font-medium text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                            />
                        </div>
                    </div>

                    {activeTab === 'materials' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => { setSortBy(sortBy === 'date' ? 'name' : 'date'); }}
                          className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] px-3 py-2.5 text-[10px] font-bold text-[var(--text-muted)] transition-all hover:border-[var(--accent-color)]/30 hover:text-[var(--text-primary)]"
                          title="Sıralama ölçütü"
                        >
                          {sortBy === 'date' ? <Calendar className="h-3.5 w-3.5" /> : <Type className="h-3.5 w-3.5" />}
                          {sortBy === 'date' ? 'Tarih' : 'İsim'}
                        </button>
                        <button
                          onClick={() => setSortDir(sortDir === 'desc' ? 'asc' : 'desc')}
                          className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] px-3 py-2.5 text-[10px] font-bold text-[var(--text-muted)] transition-all hover:border-[var(--accent-color)]/30 hover:text-[var(--text-primary)]"
                          title="Sıralama yönü"
                        >
                          <ArrowUpDown className="h-3.5 w-3.5" />
                          {sortDir === 'desc' ? 'Önce Yeni' : 'Önce Eski'}
                        </button>
                      </div>
                    )}
                </div>

                {filterLoading && (
                  <div className="h-0.5 w-full overflow-hidden bg-[var(--border-color)]/30">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[var(--accent-color)] via-indigo-500 to-[var(--accent-color)]"
                      initial={{ x: '-100%' }}
                      animate={{ x: '100%' }}
                      transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                    />
                  </div>
                )}
                <div className="custom-scrollbar flex flex-1 overflow-y-auto px-6 pb-8 pt-4 md:px-8">
                    {loading ? (
                        <div className="flex h-full flex-col items-center justify-center space-y-4">
                            <div className="h-12 w-12 animate-spin rounded-full border-2 border-[var(--border-color)] border-t-[var(--accent-color)]" />
                            <p className="animate-pulse font-lexend text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">
                                Arşiv yükleniyor…
                            </p>
                        </div>
                    ) : filteredItems.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex h-full flex-col items-center justify-center space-y-6 text-center"
                        >
                            <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-[2.5rem] border border-[var(--border-color)] bg-[var(--bg-secondary)]">
                                <i className="fa-solid fa-folder-open text-5xl text-[var(--text-muted)] opacity-30"></i>
                                <div className="absolute inset-0 bg-gradient-to-br from-[var(--accent-color)]/8 to-transparent" />
                            </div>
                            <div className="max-w-sm px-4">
                                <h3 className="font-lexend mb-2 text-xl font-bold text-[var(--text-primary)]">Kayıt yok</h3>
                                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                                    {activeTab === 'vision'
                                        ? 'Bu kategoride onaylanmış Vision etkinliği bulunmuyor. Öğretmenlerin gönderdiği etkinlikler yönetici onayından sonra burada görünür.'
                                        : 'Arama veya seçtiğin kategoride sonuç çıkmadı. Farklı bir filtre deneyebilir veya yeni materyal üreterek arşive ekleyebilirsin.'}
                                </p>
                            </div>
                        </motion.div>
                    ) : (
                        <div className="pb-24">
                            <motion.div
                                layout
                                className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
                            >
                                <AnimatePresence mode='popLayout'>
                                    {activeTab === 'materials' && (filteredItems as SavedWorksheet[]).map((item) => (
                                        <MaterialCard 
                                            key={item.id} 
                                            item={item} 
                                            onLoad={onLoad} 
                                            onDelete={(id: string) => setConfirmDelete({ id, type: 'materials' })} 
                                            onShare={(ws) => setShareModal({ isOpen: true, item: ws })}
                                            onReport={(ws) => setFeedbackModal({ isOpen: true, item: ws })}
                                            onPrint={(ws) => handlePrintOrDownload(ws, 'print')}
                                            onDownloadPdf={(ws) => handlePrintOrDownload(ws, 'download')}
                                            onDuplicate={handleDuplicateWorksheet}
                                            onAddToFascicle={handleAddToFascicle}
                                            isReadOnly={isReadOnly}
                                            canDelete={canDelete}
                                            canExport={canExport}
                                            canCreate={canCreate}
                                        />
                                    ))}
                                    {activeTab === 'reports' && (filteredItems as SavedAssessment[]).map((item) => (
                                        <ReportCard 
                                            key={item.id} 
                                            item={item} 
                                            onLoad={onLoad} 
                                            onDelete={(id: string) => setConfirmDelete({ id, type: 'reports' })} 
                                            isReadOnly={isReadOnly}
                                            canDelete={canDelete}
                                        />
                                    ))}
                                    {activeTab === 'plans' && (filteredItems as Curriculum[]).map((item) => (
                                        <PlanCard 
                                            key={item.id} 
                                            item={item} 
                                            onLoad={onLoad} 
                                            onDelete={(id: string) => setConfirmDelete({ id, type: 'plans' })} 
                                            isReadOnly={isReadOnly}
                                            canDelete={canDelete}
                                        />
                                    ))}
                                    {activeTab === 'vision' && (filteredItems as GeneratedActivity[]).map((item) => (
                                        <VisionMaterialCard
                                            key={item.id}
                                            item={item}
                                            onPreview={(activity) => setSelectedVisionActivity(activity)}
                                        />
                                    ))}
                                </AnimatePresence>
                            </motion.div>

                            {/* Share Modal Integration */}
                            <ShareModal 
                                isOpen={shareModal.isOpen}
                                onClose={() => setShareModal({ isOpen: false, item: null })}
                                worksheetId={shareModal.item?.id}
                                worksheetTitle={shareModal.item?.name}
                                onShare={async (receiverIds, _permission, message) => {
                                    if (shareModal.item?.id && user) {
                                        await worksheetService.shareWorksheet(shareModal.item.id, user.id, user.name, receiverIds, message);
                                        toast.success("Paylaşım başarıyla gönderildi.");
                                        setShareModal({ isOpen: false, item: null });
                                    }
                                }}
                            />

                            <VisionModalViewer
    isOpen={!!selectedVisionActivity}
    activity={selectedVisionActivity}
    onClose={() => setSelectedVisionActivity(null)}
/>

{/* Feedback Modal Integration */}
                            <FeedbackModal 
                                isOpen={feedbackModal.isOpen}
                                onClose={() => setFeedbackModal({ isOpen: false, item: null })}
                                activityType={feedbackModal.item?.activityType || null}
                                activityTitle={feedbackModal.item?.name}
                            />

                            {activeTab === 'materials' && hasMore && filteredItems.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    whileInView={{ opacity: 1 }}
                                    className="mt-12 flex justify-center md:mt-16"
                                >
                                    <button
                                        type="button"
                                        onClick={handleLoadMore}
                                        disabled={loadingMore}
                                        className="group relative overflow-hidden rounded-2xl p-px shadow-lg transition-shadow hover:shadow-xl"
                                    >
                                        <div
                                            className={cn(
                                                'absolute inset-0 bg-gradient-to-r from-[var(--accent-color)]/40 via-indigo-500/35 to-[var(--accent-color)]/40',
                                                loadingMore ? 'animate-pulse' : '',
                                            )}
                                            aria-hidden
                                        />
                                        <div className="relative flex items-center gap-3 rounded-[0.9rem] bg-[var(--bg-paper)] px-10 py-3.5 font-lexend text-xs font-black uppercase tracking-[0.14em] text-[var(--text-primary)] transition-colors group-hover:bg-[var(--bg-secondary)]">
                                            {loadingMore ? (
                                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--border-color)] border-t-[var(--accent-color)]" />
                                            ) : (
                                                <ChevronDown className="h-5 w-5 transition-transform group-hover:translate-y-0.5" aria-hidden />
                                            )}
                                            {loadingMore ? 'Yükleniyor…' : 'Daha fazla materyal'}
                                        </div>
                                    </button>
                                </motion.div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                isOpen={!!confirmDelete}
                title="Öğeyi Sil"
                message="Bu öğeyi arşivden kaldırmak istediğinize emin misiniz? Bu işlem geri alınamaz."
                confirmLabel="Arşivden Kaldır"
                onConfirm={handleDeleteConfirm}
                onCancel={() => setConfirmDelete(null)}
            />

            <div className="pointer-events-none absolute bottom-6 right-6 z-20 hidden md:block">
                <div className="pointer-events-none flex items-center gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)]/92 px-5 py-2.5 shadow-lg backdrop-blur-xl">
                    <i className="fa-solid fa-wand-magic-sparkles text-sm text-[var(--accent-color)]"></i>
                    <span className="font-lexend text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                        Şifreli kayıt · kişisel arşiv
                    </span>
                </div>
            </div>
        </div>
    );
};