import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SavedWorksheet, SavedAssessment } from '../types';
import { ACTIVITIES } from '../constants';
import { useAuthStore } from '../store/useAuthStore';
import { useToastStore } from '../store/useToastStore';
import { useFascicleStore } from '../store/useFascicleStore';
import { useRBAC } from '../hooks/useRBAC';
import { worksheetService } from '../services/worksheetService';
import { assessmentService } from '../services/assessmentService';
import { printService } from '../utils/printService';
import { logError } from '../utils/logger.js';
import {
  buildSharedStudioItems,
  collectSharedSenders,
  computeSharedStudioStats,
  filterSharedStudioItems,
  formatSharedDate,
  sortSharedStudioItems,
  type SharedStudioItem,
  type SharedStudioSort,
  type SharedStudioTab,
} from './sharedStudio/sharedStudioUtils';
import {
  loadSharedReadState,
  saveSharedReadState,
  withSharedRead,
} from './sharedStudio/sharedReadState';

interface SharedWorksheetsViewProps {
  onLoad: (worksheet: SavedWorksheet | SavedAssessment) => void;
  onBack: () => void;
}

const TABS: Array<{ id: SharedStudioTab; label: string; icon: string }> = [
  { id: 'all', label: 'Tümü', icon: 'fa-layer-group' },
  { id: 'materials', label: 'Materyaller', icon: 'fa-file-lines' },
  { id: 'reports', label: 'Raporlar', icon: 'fa-clipboard-check' },
];

const SORT_OPTIONS: Array<{ id: SharedStudioSort; label: string }> = [
  { id: 'newest', label: 'En yeni' },
  { id: 'oldest', label: 'En eski' },
  { id: 'name', label: 'Ada göre' },
  { id: 'sender', label: 'Paylaşana göre' },
];

const resolveActivityTitle = (type: SavedWorksheet['activityType']): string =>
  ACTIVITIES.find((activity) => activity.id === type)?.title || String(type);

export const SharedWorksheetsView: React.FC<SharedWorksheetsViewProps> = ({ onLoad, onBack }) => {
  const { user } = useAuthStore();
  const toast = useToastStore();
  const { hasPermission } = useRBAC();
  const canExport = hasPermission('shared-materials', 'export');

  const [worksheets, setWorksheets] = useState<SavedWorksheet[]>([]);
  const [assessments, setAssessments] = useState<SavedAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<SharedStudioTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [senderFilter, setSenderFilter] = useState<string>('all');
  const [sort, setSort] = useState<SharedStudioSort>('newest');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<SharedStudioItem | null>(null);
  const [readState, setReadState] = useState<Record<string, string>>(() =>
    loadSharedReadState(user?.id)
  );


  useEffect(() => {
    setReadState(loadSharedReadState(user?.id));
  }, [user?.id]);

  const loadAssessments = useCallback(async () => {
    if (!user?.id) {
      setAssessments([]);
      return;
    }
    try {
      const next = await assessmentService.getSharedAssessments(user.id);
      setAssessments(next);
    } catch (error) {
      logError(error instanceof Error ? error : String(error), {
        context: 'SharedWorksheetsView.loadAssessments',
      });
    }
  }, [user?.id]);

  const loadFallback = useCallback(async () => {
    if (!user?.id) return;
    const result = await worksheetService.getSharedWithMe(user.id, 0, 200);
    setWorksheets(result.items);
  }, [user?.id]);

  const loadAll = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setRefreshing(true);
    setLoadError(null);
    try {
      await Promise.all([loadFallback(), loadAssessments()]);
    } catch (error) {
      logError(error instanceof Error ? error : String(error), {
        context: 'SharedWorksheetsView.loadAll',
      });
      setLoadError('Paylaşımlar yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.');
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [user?.id, loadFallback, loadAssessments]);

  useEffect(() => {
    if (!user?.id) {
      setWorksheets([]);
      setAssessments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    const unsubscribe = worksheetService.subscribeToSharedWithMe(
      user.id,
      (items) => {
        setWorksheets(items);
        setLoading(false);
      },
      () => {
        // Eksik index veya ağ hatasında tek seferlik okumaya düş.
        loadFallback()
          .catch((error) => {
            logError(error instanceof Error ? error : String(error), {
              context: 'SharedWorksheetsView.subscribeFallback',
            });
            setLoadError('Paylaşımlar yüklenemedi. Yeniden deneyin.');
          })
          .finally(() => setLoading(false));
      }
    );

    loadAssessments();

    return () => unsubscribe();
  }, [user?.id, loadFallback, loadAssessments]);

  const items = useMemo(
    () => buildSharedStudioItems(worksheets, assessments, resolveActivityTitle),
    [worksheets, assessments]
  );

  const stats = useMemo(() => computeSharedStudioStats(items, readState), [items, readState]);
  const senders = useMemo(() => collectSharedSenders(items), [items]);

  const visibleItems = useMemo(
    () =>
      sortSharedStudioItems(
        filterSharedStudioItems(items, { query: searchQuery, sender: senderFilter, tab }),
        sort
      ),
    [items, searchQuery, senderFilter, tab, sort]
  );

  const selectedItem = useMemo(() => {
    if (selectedKey) {
      const found = visibleItems.find((item) => `${item.type}:${item.id}` === selectedKey);
      if (found) return found;
    }
    return visibleItems[0] ?? null;
  }, [selectedKey, visibleItems]);

  const markRead = useCallback(
    (item: SharedStudioItem) => {
      if (!user?.id) return;
      const entryKey = `${item.type}:${item.id}`;
      if (readState[entryKey]) return;
      const readAt = new Date().toISOString();
      setReadState((prev) => {
        if (prev[entryKey]) return prev;
        const next = withSharedRead(prev, item.type, item.id, readAt);
        saveSharedReadState(user.id, next);
        return next;
      });
    },
    [user?.id, readState]
  );

  const handleSelect = (item: SharedStudioItem) => {
    setSelectedKey(`${item.type}:${item.id}`);
    markRead(item);
  };

  const handleOpen = (item: SharedStudioItem) => {
    markRead(item);
    if (item.type === 'assessment' && item.assessment) {
      onLoad(item.assessment);
      return;
    }
    if (item.worksheet) onLoad(item.worksheet);
  };

  const handleArchive = async (item: SharedStudioItem) => {
    if (!user || !item.worksheet) return;
    const worksheet = item.worksheet;
    try {
      await worksheetService.saveWorksheet(
        user.id,
        `${worksheet.name} (Arşiv)`,
        worksheet.activityType,
        worksheet.worksheetData,
        worksheet.icon,
        worksheet.category || { id: 'archived', title: 'Arşivlenmiş' },
        worksheet.styleSettings,
        worksheet.studentProfile,
        worksheet.studentId,
        worksheet.studentName
      );
      toast.success(`"${worksheet.name}" dijital arşivinize kopyalandı.`);
    } catch (error) {
      logError(error instanceof Error ? error : String(error), {
        context: 'SharedWorksheetsView.handleArchive',
      });
      toast.error('Arşivleme sırasında bir hata oluştu.');
    }
  };

  const handlePrintOrDownload = (item: SharedStudioItem, action: 'print' | 'download') => {
    if (!item.worksheet) return;
    onLoad(item.worksheet);
    toast.info(action === 'download' ? 'PDF hazırlanıyor...' : 'Yazdırma önizlemesi hazırlanıyor...');
    setTimeout(() => {
      const targetSelector =
        '#print-container, #print-target, #worksheet-preview-root, .worksheet-page, #math-canvas-container .math-canvas-page, #sinav-print-target, #mat-sinav-print-inner';
      printService
        .generatePdf(targetSelector, item.title || 'Paylasilan_Etkinlik', { action })
        .catch((error) => {
          logError(error instanceof Error ? error : String(error), {
            context: 'SharedWorksheetsView.handlePrintOrDownload',
          });
        });
    }, 900);
  };

  const handleAddToBooklet = (item: SharedStudioItem) => {
    if (!user || !item.worksheet) return;
    const { addItem, items: bookletItems } = useFascicleStore.getState();
    addItem({
      id: crypto.randomUUID(),
      type: item.worksheet.activityType,
      difficulty: 'Orta',
      pageCount: item.pageCount,
      order: bookletItems.length,
      content: item.worksheet.worksheetData,
    });
    toast.success(`"${item.title}" Fasikül & Kitapçık stüdyosuna eklendi!`);
  };

  const handleConfirmedRemove = async () => {
    if (!user || !confirmRemove) return;
    const target = confirmRemove;
    setConfirmRemove(null);
    try {
      if (target.type === 'assessment') {
        await assessmentService.removeSharedAssessment(target.id, user.id);
        setAssessments((prev) => prev.filter((assessment) => assessment.id !== target.id));
      } else {
        await worksheetService.removeFromSharedWithMe(target.id, user.id);
        setWorksheets((prev) => prev.filter((worksheet) => worksheet.id !== target.id));
      }
      if (`${target.type}:${target.id}` === selectedKey) setSelectedKey(null);
      toast.success('Paylaşım listenizden kaldırıldı. Gönderenin arşivi değişmedi.');
    } catch (error) {
      logError(error instanceof Error ? error : String(error), {
        context: 'SharedWorksheetsView.handleConfirmedRemove',
      });
      toast.error('Paylaşım kaldırılamadı. Lütfen yeniden deneyin.');
    }
  };

  if (!user) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 rounded-3xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-10 text-center">
        <i className="fa-solid fa-lock text-2xl text-[var(--accent-color)]" />
        <p className="text-sm font-bold text-[var(--text-primary)]">Paylaşımları görmek için oturum açın.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold"
        >
          Geri Dön
        </button>
      </div>
    );
  }

  const statCards = [
    { label: 'Toplam İçerik', value: stats.total, icon: 'fa-inbox', tone: 'text-indigo-600' },
    { label: 'Materyal', value: stats.materials, icon: 'fa-file-lines', tone: 'text-teal-600' },
    { label: 'Rapor', value: stats.reports, icon: 'fa-clipboard-check', tone: 'text-emerald-600' },
    { label: 'Paylaşan Kişi', value: stats.senders, icon: 'fa-user-group', tone: 'text-amber-600' },
  ];

  return (
    <div className="h-full flex flex-col overflow-hidden rounded-3xl border border-[var(--border-color)] bg-[var(--bg-paper)] shadow-xl font-lexend text-[var(--text-primary)]">
      {/* Header */}
      <div className="shrink-0 border-b border-[var(--border-color)] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-muted)] border border-[var(--accent-color)]/25 text-[var(--accent-color)]">
              <i className="fa-solid fa-share-nodes text-lg" />
            </div>
            <div>
              <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-black tracking-tight">
                Paylaşım Stüdyosu
                {stats.unread > 0 && (
                  <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-black text-white">
                    {stats.unread} yeni
                  </span>
                )}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Sizinle paylaşılan materyal ve raporları tek yerden inceleyin, yazdırın ve arşivleyin.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              disabled={refreshing}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-bold transition-all hover:border-[var(--accent-color)]/40 disabled:opacity-50"
            >
              <i className={`fa-solid fa-rotate ${refreshing ? 'fa-spin' : ''} mr-1.5`} />
              Yenile
            </button>
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-bold transition-all hover:border-[var(--accent-color)]/40"
            >
              <i className="fa-solid fa-arrow-left mr-1.5" />
              Geri Dön
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/60 px-3.5 py-2.5"
            >
              <p className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                <i className={`fa-solid ${card.icon} ${card.tone}`} />
                {card.label}
              </p>
              <p className="mt-1 text-xl font-black">{card.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="shrink-0 border-b border-[var(--border-color)] px-5 py-3 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex overflow-x-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/60 p-1">
            {TABS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setTab(entry.id);
                  setSelectedKey(null);
                }}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-widest transition-all ${
                  tab === entry.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <i className={`fa-solid ${entry.icon} text-[10px]`} />
                {entry.label}
                <span className="rounded-md bg-black/10 px-1.5 py-0.5 text-[8px]">
                  {entry.id === 'all'
                    ? stats.total
                    : entry.id === 'materials'
                      ? stats.materials
                      : stats.reports}
                </span>
              </button>
            ))}
          </div>

          <div className="relative flex-1">
            <i className="fa-solid fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Materyal, etkinlik türü, paylaşan veya not ara..."
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] py-2.5 pl-9 pr-4 text-xs font-medium text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent-color)]"
            />
          </div>

          <div className="flex gap-2">
            {senders.length > 0 && (
              <select
                value={senderFilter}
                onChange={(event) => setSenderFilter(event.target.value)}
                aria-label="Paylaşan filtresi"
                className="cursor-pointer rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-xs font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="all">Tüm Paylaşanlar</option>
                {senders.map((sender) => (
                  <option key={sender} value={sender}>
                    {sender}
                  </option>
                ))}
              </select>
            )}
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SharedStudioSort)}
              aria-label="Sıralama"
              className="cursor-pointer rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-xs font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--border-color)] border-t-[var(--accent-color)]" />
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">
              Paylaşımlar yükleniyor...
            </p>
          </div>
        ) : loadError ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <i className="fa-solid fa-triangle-exclamation text-2xl text-amber-500" />
            <p className="text-sm font-bold">{loadError}</p>
            <button
              type="button"
              onClick={loadAll}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              Yeniden Dene
            </button>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-3xl border border-[var(--accent-color)]/20 bg-[var(--accent-muted)]">
              <i className="fa-solid fa-inbox text-xl text-[var(--accent-color)]" />
            </div>
            <p className="font-bold">
              {searchQuery || senderFilter !== 'all' || tab !== 'all'
                ? 'Bu filtreye uyan paylaşım yok'
                : 'Henüz sizinle paylaşılan içerik yok'}
            </p>
            <p className="mt-1 max-w-sm text-xs text-[var(--text-muted)]">
              {searchQuery || senderFilter !== 'all' || tab !== 'all'
                ? 'Arama veya filtreleri değiştirmeyi deneyin.'
                : 'Meslektaşlarınız size materyal veya rapor paylaştığında burada listelenir.'}
            </p>
          </div>
        ) : (
          <div className="flex h-full flex-col lg:flex-row">
            {/* List */}
            <div className="custom-scrollbar overflow-y-auto border-b border-[var(--border-color)] p-3 lg:w-2/5 lg:border-b-0 lg:border-r">
              <ul className="space-y-2">
                {visibleItems.map((item) => {
                  const entryKey = `${item.type}:${item.id}`;
                  const isSelected = selectedItem ? `${selectedItem.type}:${selectedItem.id}` === entryKey : false;
                  const isUnread = !readState[entryKey];
                  return (
                    <li key={entryKey}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item)}
                        className={`w-full rounded-2xl border p-3 text-left transition-all ${
                          isSelected
                            ? 'border-indigo-500/60 bg-[var(--accent-muted)]'
                            : 'border-[var(--border-color)] bg-[var(--bg-secondary)]/40 hover:border-[var(--accent-color)]/40'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              item.type === 'assessment'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : 'bg-blue-500/15 text-blue-600'
                            }`}
                          >
                            <i className={`fa-solid ${item.type === 'assessment' ? 'fa-clipboard-check' : 'fa-file-lines'}`} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold">{item.title}</span>
                              {isUnread && (
                                <span className="shrink-0 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-white">
                                  Yeni
                                </span>
                              )}
                            </span>
                            <span className="mt-0.5 block truncate text-[11px] text-[var(--text-muted)]">
                              {item.subtitle}
                            </span>
                            <span className="mt-1 flex items-center gap-2 text-[10px] font-semibold text-[var(--text-muted)]">
                              <i className="fa-solid fa-user text-[9px]" />
                              {item.senderName}
                              <span className="opacity-40">·</span>
                              {formatSharedDate(item.createdAt)}
                            </span>
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Detail */}
            <div className="custom-scrollbar flex-1 overflow-y-auto p-5 sm:p-6">
              {selectedItem ? (
                <div className="space-y-5">
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl text-white shadow-md ${
                        selectedItem.type === 'assessment'
                          ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
                          : 'bg-gradient-to-br from-blue-500 to-cyan-600'
                      }`}
                    >
                      <i className={`fa-solid ${selectedItem.type === 'assessment' ? 'fa-clipboard-check' : 'fa-file-lines'}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600">
                        {selectedItem.type === 'assessment' ? 'Değerlendirme Raporu' : 'Eğitim Materyali'}
                      </p>
                      <h3 className="mt-1 text-lg font-black leading-tight">{selectedItem.title}</h3>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">{selectedItem.subtitle}</p>
                    </div>
                  </div>

                  {selectedItem.message && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/60 p-4">
                      <p className="text-[9px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                        Gönderen Notu
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm font-medium italic text-[var(--text-primary)]">
                        &ldquo;{selectedItem.message}&rdquo;
                      </p>
                    </div>
                  )}

                  <dl className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Paylaşan', value: selectedItem.senderName },
                      { label: 'Tarih', value: formatSharedDate(selectedItem.createdAt) },
                      { label: 'Etkinlik Türü', value: selectedItem.activityTitle },
                      {
                        label: 'Kapsam',
                        value:
                          selectedItem.type === 'assessment'
                            ? 'Anonim öğrenci özeti'
                            : `${selectedItem.pageCount} sayfa`,
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/40 p-3"
                      >
                        <dt className="text-[9px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                          {row.label}
                        </dt>
                        <dd className="mt-1 truncate text-xs font-bold">{row.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <p className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/40 px-3 py-2 text-[10px] font-medium text-[var(--text-muted)]">
                    <i className="fa-solid fa-shield-halved mr-1.5" />
                    Paylaşılan içerik salt-okunurdur. Öğrenci adı ve tanı bilgisi gösterilmez (KVKK Madde 6).
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpen(selectedItem)}
                      className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/20 transition-all hover:bg-indigo-700"
                    >
                      <i className="fa-solid fa-up-right-from-square" />
                      {selectedItem.type === 'assessment' ? 'Raporu Aç' : 'Stüdyoda Aç'}
                    </button>

                    {canExport && selectedItem.type === 'worksheet' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handlePrintOrDownload(selectedItem, 'print')}
                          className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold transition-all hover:border-emerald-500/40"
                        >
                          <i className="fa-solid fa-print text-emerald-600" />
                          Yazdır
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintOrDownload(selectedItem, 'download')}
                          className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold transition-all hover:border-teal-500/40"
                        >
                          <i className="fa-solid fa-file-pdf text-teal-600" />
                          PDF
                        </button>
                      </>
                    )}

                    {selectedItem.type === 'worksheet' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleArchive(selectedItem)}
                          className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold transition-all hover:border-amber-500/40"
                        >
                          <i className="fa-solid fa-box-archive text-amber-600" />
                          Arşive Kopyala
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddToBooklet(selectedItem)}
                          className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold transition-all hover:border-sky-500/40"
                        >
                          <i className="fa-solid fa-book-medical text-sky-600" />
                          Fasiküle Ekle
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setConfirmRemove(selectedItem)}
                      className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-bold text-rose-600 transition-all hover:bg-rose-500/20"
                    >
                      <i className="fa-solid fa-trash-alt" />
                      Listemden Kaldır
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                  Detay için bir paylaşım seçin.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirmation */}
      {confirmRemove && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setConfirmRemove(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shared-studio-remove-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-6 shadow-2xl"
          >
            <h3 id="shared-studio-remove-title" className="mb-1 text-base font-black">
              Paylaşılanı Kaldır
            </h3>
            <p className="mb-5 text-xs text-[var(--text-secondary)]">
              {confirmRemove.title} yalnızca sizin paylaşım listenizden kaldırılacak. Gönderenin arşivinden
              silinmez.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRemove(null)}
                className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-xs font-bold hover:bg-[var(--bg-secondary)]"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleConfirmedRemove}
                className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-600"
              >
                Listeden Kaldır
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
