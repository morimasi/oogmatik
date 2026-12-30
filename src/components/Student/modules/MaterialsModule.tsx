import React, { useState, useMemo, useEffect } from 'react';
import { SavedWorksheet, SavedAssessment } from '../../../types';
import { useToastStore } from '../../../store/useToastStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { getMaterialCategories } from './studentDashboardData';
import { logError } from '../../../utils/logger';
import { recycleBinService } from '../../../services/recycleBinService';
import { StudentModal } from '../shared/StudentModal';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { ModuleHeader } from '../shared/ModuleHeader';
import { EmptyState } from '../shared/EmptyState';
import { anonymizeStudentId } from '../../../services/aiTelemetryService';
import {
  buildIsolatedDocument,
  downloadFile,
  escapeHtml,
  formatTrDate,
  KVKK_EXPORT_META,
  printHtmlDocument,
} from '../../../services/studentExportService';

type MaterialItem = (SavedWorksheet & { type: 'worksheet' }) | (SavedAssessment & { type: 'assessment' });

interface MaterialsModuleProps {
  studentId: string;
  worksheets: SavedWorksheet[];
  assessments: SavedAssessment[];
  onLoadMaterial?: (ws: SavedWorksheet) => void;
}

export const MaterialsModule: React.FC<MaterialsModuleProps> = ({
  studentId,
  worksheets,
  assessments,
  onLoadMaterial,
}) => {
  const { user, updateUser } = useAuthStore();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name'>('newest');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const PAGE_SIZE = 9;
  const [favorites, setFavorites] = useState<Set<string>>(
    () => new Set(user?.materialFavorites || [])
  );
  const [showPreview, setShowPreview] = useState<MaterialItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MaterialItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Favorileri kullanıcı dokümanındaki güncel listeyle senkronla.
  useEffect(() => {
    const remote = user?.materialFavorites;
    if (!remote) return;
    setFavorites((prev) => {
      const localKeys = Array.from(prev).sort().join('|');
      const remoteKeys = [...remote].sort().join('|');
      return localKeys === remoteKeys ? prev : new Set(remote);
    });
  }, [user?.materialFavorites]);

  const allItems: MaterialItem[] = useMemo(() => [
    ...worksheets.map(ws => ({ ...ws, type: 'worksheet' } as const)),
    ...assessments.map(a => ({ ...a, type: 'assessment' } as const))
  ], [worksheets, assessments]);

  const categories = useMemo(() => getMaterialCategories(worksheets), [worksheets]);

  const filtered = useMemo(() => {
    let result = [...allItems];

    if (activeCategory !== 'all') {
      result = result.filter(item => {
        if (item.type === 'worksheet') {
          return (item.category?.title || 'Genel').toLowerCase() === activeCategory.toLowerCase();
        } else {
          // For assessments, show if category is 'Analizler' or similar
          return activeCategory.toLowerCase().includes('analiz') || activeCategory.toLowerCase().includes('rapor');
        }
      });
    }
    if (searchQuery) {
      result = result.filter(item => {
        const name = item.type === 'worksheet' ? item.name : `${item.studentName} Değerlendirme Raporu`;
        const category = item.type === 'worksheet' ? (item.category?.title || '') : 'Analizler';
        return name.toLowerCase().includes(searchQuery.toLowerCase()) || category.toLowerCase().includes(searchQuery.toLowerCase());
      });
    }

    const nameOf = (item: MaterialItem) =>
      item.type === 'worksheet' ? item.name : `${item.studentName} Değerlendirme Raporu`;
    return result.sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === 'name') return nameOf(a).localeCompare(nameOf(b), 'tr');
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [allItems, activeCategory, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [activeCategory, searchQuery, sortBy]);

  const toggleFavorite = async (id: string) => {
    const previous = favorites;
    const next = new Set(previous);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFavorites(next);

    if (!user) return;
    try {
      await updateUser({ materialFavorites: Array.from(next) });
    } catch (err) {
      setFavorites(previous);
      logError('Materyal favorisi kaydedilemedi', {
        error: err instanceof Error ? err.message : String(err),
        context: 'MaterialsModule-favorite',
      });
      useToastStore.getState().error('Favori kaydedilemedi. Lütfen tekrar deneyin.');
    }
  };

  const handlePrint = () => {
    if (!showPreview) return;
    const studentRef = anonymizeStudentId(studentId);
    const itemName = getItemName(showPreview);
    const worksheetPages =
      showPreview.type === 'worksheet' && Array.isArray(showPreview.worksheetData)
        ? showPreview.worksheetData.length
        : 0;
    const html = buildIsolatedDocument(
      `Materyal — ${studentRef}`,
      `<h1>${escapeHtml(itemName)}</h1>
       <p class="meta">${escapeHtml(studentRef)} &middot; ${escapeHtml(getItemCategory(showPreview))} &middot; ${escapeHtml(
         getItemActivityType(showPreview)
       )}</p>
       <p>Oluşturulma: ${escapeHtml(formatTrDate(showPreview.createdAt))}</p>
       ${worksheetPages > 0 ? `<p>Toplam ${worksheetPages} sayfa</p>` : '<p>Materyal içeriği özetidir.</p>'}`
    );
    const ok = printHtmlDocument(html);
    if (!ok) useToastStore.getState().error('Yazdırma başlatılamadı.');
  };

  const handleDownload = (item: MaterialItem) => {
    const studentRef = anonymizeStudentId(studentId);
    const payload = {
      generatedAt: new Date().toISOString(),
      studentRef,
      materialType: item.type,
      name: item.type === 'worksheet' ? item.name : 'Değerlendirme Raporu',
      activityType: item.type === 'worksheet' ? item.activityType : 'Değerlendirme',
      category: getItemCategory(item),
      createdAt: item.createdAt,
      kvkk: KVKK_EXPORT_META,
    };
    const ok = downloadFile(
      `materyal-${studentRef}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
    if (ok) useToastStore.getState().success('Anonim materyal özeti indirildi.');
    else useToastStore.getState().error('İndirme bu ortamda desteklenmiyor.');
  };

  const handleDelete = (item: MaterialItem) => {
    setPendingDelete(item);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const item = pendingDelete;
    setIsDeleting(true);
    try {
      const collectionName = item.type === 'worksheet' ? 'saved_worksheets' : 'saved_assessments';
      await recycleBinService.archiveMaterial(collectionName, item.id, getItemName(item), user?.name || 'Bilinmeyen');
      useToastStore.getState().success('Materyal geri dönüşüm kutusuna taşındı.', 3000);
      setPendingDelete(null);
      setShowPreview((current) => (current?.id === item.id ? null : current));
    } catch (err) {
      logError('Materyal silinemedi', { error: err instanceof Error ? err.message : String(err), context: 'MaterialsModule-delete' });
      useToastStore.getState().error('Silme hatası: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsDeleting(false);
    }
  };

  const getItemName = (item: MaterialItem) => {
    return item.type === 'worksheet' ? item.name : `${item.studentName} Değerlendirme Raporu`;
  };

  const getItemCategory = (item: MaterialItem) => {
    return item.type === 'worksheet' ? (item.category?.title || 'Genel') : 'Analizler';
  };

  const getItemIcon = (item: MaterialItem) => {
    return item.type === 'worksheet' ? item.icon : 'fa-chart-line';
  };

  const getItemActivityType = (item: MaterialItem) => {
    return item.type === 'worksheet' ? item.activityType : 'Değerlendirme';
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* Header */}
      <ModuleHeader
        title="Materyaller"
        subtitle={`${allItems.length} materyal • ${categories.length + 1} kategori`}
        icon="fa-solid fa-scroll"
        actions={
          <div className="flex bg-[var(--bg-secondary)] p-0.5 rounded-lg">
            <button onClick={() => setViewMode('grid')} aria-label="Izgara görünümü" className={`w-8 h-8 rounded-md flex items-center justify-center text-[11px] transition-all ${viewMode === 'grid' ? 'bg-[var(--bg-paper)] text-[var(--accent-color)] shadow-sm' : 'text-[var(--text-muted)]'}`}>
              <i className="fa-solid fa-grid-2"></i>
            </button>
            <button onClick={() => setViewMode('list')} aria-label="Liste görünümü" className={`w-8 h-8 rounded-md flex items-center justify-center text-[11px] transition-all ${viewMode === 'list' ? 'bg-[var(--bg-paper)] text-[var(--accent-color)] shadow-sm' : 'text-[var(--text-muted)]'}`}>
              <i className="fa-solid fa-list"></i>
            </button>
          </div>
        }
      />

      {/* Search + Sort */}
      <div className="flex flex-col md:flex-row gap-2">
        <div className="relative flex-1">
          <i className="fa-solid fa-search absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] text-[11px]"></i>
          <input
            type="text"
            placeholder="Materyal ara..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2.5 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl text-[12px] outline-none focus:ring-1 focus:ring-[var(--accent-color)]/50 text-[var(--text-primary)]"
          />
        </div>
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value as 'newest' | 'oldest' | 'name')}
          aria-label="Sıralama"
          className="px-3 py-2.5 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl text-[11px] font-bold text-[var(--text-secondary)] outline-none cursor-pointer"
        >
          <option value="newest">En Yeni</option>
          <option value="oldest">En Eski</option>
          <option value="name">İsme Göre</option>
        </select>
      </div>

      {/* Category Pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          onClick={() => setActiveCategory('all')}
          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap transition-all ${activeCategory === 'all' ? 'bg-[var(--accent-color)] text-white shadow-lg shadow-[var(--accent-color)]/20' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-[var(--border-color)] hover:border-[var(--accent-color)]/50'}`}
        >
          Tümü ({allItems.length})
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.label)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap transition-all flex items-center gap-1.5 ${activeCategory === cat.label ? 'bg-[var(--accent-color)] text-white shadow-lg shadow-[var(--accent-color)]/20' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-[var(--border-color)] hover:border-[var(--accent-color)]/50'}`}
          >
            <i className={`fa-solid ${cat.icon} text-[11px]`}></i>
            {cat.label} ({cat.count})
          </button>
        ))}
        <button
          onClick={() => setActiveCategory('Analizler')}
          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap transition-all flex items-center gap-1.5 ${activeCategory === 'Analizler' ? 'bg-[var(--accent-color)] text-white shadow-lg shadow-[var(--accent-color)]/20' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-[var(--border-color)] hover:border-[var(--accent-color)]/50'}`}
        >
          <i className="fa-solid fa-chart-line text-[11px]"></i>
          Analizler ({assessments.length})
        </button>
      </div>

      {/* Materials Grid/List */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {paginated.map(item => (
            <div key={item.id} className="bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl overflow-hidden transition-all hover:border-[var(--accent-color)]/30 hover:shadow-lg group">
              {/* Card Header */}
              <div className="p-3 pb-0">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 bg-[var(--accent-muted)] text-[var(--accent-color)] rounded-xl flex items-center justify-center group-hover:bg-[var(--accent-color)] group-hover:text-white transition-all">
                      <i className={`fa-solid ${getItemIcon(item)} text-sm`}></i>
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase truncate leading-tight">{getItemName(item)}</h4>
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">{getItemCategory(item)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleFavorite(item.id)}
                    aria-pressed={favorites.has(item.id)}
                    aria-label={favorites.has(item.id) ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                    className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${favorites.has(item.id) ? 'text-amber-500 bg-amber-500/10' : 'text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:text-amber-500'}`}
                    title={favorites.has(item.id) ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
                  >
                    <i className={`fa-${favorites.has(item.id) ? 'solid' : 'regular'} fa-star text-[12px]`}></i>
                  </button>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-3 pt-2">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-medium mb-2">
                  <span><i className="fa-solid fa-calendar mr-1"></i>{new Date(item.createdAt).toLocaleDateString('tr-TR')}</span>
                  <span className="uppercase">{getItemActivityType(item)}</span>
                </div>
                <div className="flex gap-1.5">
                  {item.type === 'worksheet' && (
                    <button onClick={() => onLoadMaterial?.(item)} className="flex-1 py-1.5 bg-[var(--bg-secondary)] text-[var(--text-secondary)] rounded-lg text-[11px] font-medium uppercase hover:bg-[var(--accent-muted)] hover:text-[var(--accent-color)] transition-all flex items-center justify-center gap-1">
                      <i className="fa-solid fa-eye text-[11px]"></i> Önizle
                    </button>
                  )}
                  <button onClick={() => { setShowPreview(item); }} className="flex-1 py-1.5 bg-[var(--accent-color)] text-white rounded-lg text-[11px] font-medium uppercase hover:opacity-90 transition-all flex items-center justify-center gap-1">
                    <i className="fa-solid fa-info-circle text-[11px]"></i> Bilgi
                  </button>
                  <button onClick={() => handleDownload(item)} title="İndir" aria-label="İndir" className="w-7 py-1.5 bg-[var(--bg-secondary)] text-[var(--text-muted)] rounded-lg text-[11px] font-medium hover:text-[var(--accent-color)] transition-all flex items-center justify-center">
                    <i className="fa-solid fa-download text-[11px]"></i>
                  </button>
                  <button onClick={() => handleDelete(item)} title="Sil" aria-label="Sil" className="w-7 py-1.5 bg-[var(--bg-secondary)] text-[var(--text-muted)] rounded-lg text-[11px] font-medium hover:text-red-500 transition-all flex items-center justify-center">
                    <i className="fa-solid fa-trash-can text-[11px]"></i>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {paginated.map(item => (
            <div key={item.id} className="bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-3 transition-all hover:border-[var(--accent-color)]/30 group flex items-center gap-3">
              <div className="w-10 h-10 bg-[var(--accent-muted)] text-[var(--accent-color)] rounded-xl flex items-center justify-center group-hover:bg-[var(--accent-color)] group-hover:text-white transition-all shrink-0">
                <i className={`fa-solid ${getItemIcon(item)} text-sm`}></i>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase truncate">{getItemName(item)}</h4>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">{getItemCategory(item)}</span>
                  <span className="text-[11px] text-[var(--text-muted)]">{new Date(item.createdAt).toLocaleDateString('tr-TR')}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => toggleFavorite(item.id)}
                  aria-pressed={favorites.has(item.id)}
                  aria-label={favorites.has(item.id) ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${favorites.has(item.id) ? 'text-amber-500' : 'text-[var(--text-muted)] hover:text-amber-500'}`}
                >
                  <i className={`fa-${favorites.has(item.id) ? 'solid' : 'regular'} fa-star text-[11px]`}></i>
                </button>
                {item.type === 'worksheet' && (
                  <button onClick={() => onLoadMaterial?.(item)} title="Önizle" aria-label="Önizle" className="w-7 h-7 rounded-md bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-color)] transition-all">
                    <i className="fa-solid fa-eye text-[11px]"></i>
                  </button>
                )}
                <button onClick={() => { setShowPreview(item); }} title="Bilgi" aria-label="Bilgi" className="w-7 h-7 rounded-md bg-[var(--accent-color)] flex items-center justify-center text-white transition-all">
                  <i className="fa-solid fa-info-circle text-[11px]"></i>
                </button>
                <button onClick={() => handleDownload(item)} title="İndir" aria-label="İndir" className="w-7 h-7 rounded-md bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-color)] transition-all">
                  <i className="fa-solid fa-download text-[11px]"></i>
                </button>
                <button onClick={() => handleDelete(item)} title="Sil" aria-label="Sil" className="w-7 h-7 rounded-md bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] hover:text-red-500 transition-all">
                  <i className="fa-solid fa-trash-can text-[11px]"></i>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {filtered.length > 0 && totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setPage(p => Math.max(1, Math.min(p, totalPages) - 1))}
            disabled={safePage <= 1}
            className="px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[11px] font-bold text-[var(--text-secondary)] disabled:opacity-40"
          >
            <i className="fa-solid fa-chevron-left mr-1"></i> Önceki
          </button>
          <span className="text-[11px] font-bold text-[var(--text-muted)]">{safePage} / {totalPages}</span>
          <button
            type="button"
            onClick={() => setPage(p => Math.min(totalPages, (Number.isFinite(p) ? p : safePage) + 1))}
            disabled={safePage >= totalPages}
            className="px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[11px] font-bold text-[var(--text-secondary)] disabled:opacity-40"
          >
            Sonraki <i className="fa-solid fa-chevron-right ml-1"></i>
          </button>
        </div>
      )}

      {filtered.length === 0 && (
        <EmptyState
          icon="fa-solid fa-folder-open"
          title="Materyal bulunamadı"
          description={allItems.length === 0 ? 'Bu öğrenci için henüz materyal üretilmedi. Stüdyolardan bir etkinlik üreterek başlayın.' : 'Seçili kategori veya aramayla eşleşen materyal yok.'}
        />
      )}

      {/* Preview Modal */}
      <StudentModal
        open={!!showPreview}
        onClose={() => setShowPreview(null)}
        title={showPreview ? getItemName(showPreview) : ''}
        subtitle={showPreview ? getItemCategory(showPreview) : undefined}
        icon={showPreview ? `fa-solid ${getItemIcon(showPreview)}` : 'fa-solid fa-file'}
        footer={
          showPreview ? (
            <>
              <button onClick={handlePrint} className="flex-1 py-2 bg-[var(--bg-secondary)] text-[var(--text-secondary)] rounded-xl text-[11px] font-medium uppercase hover:bg-[var(--accent-muted)] hover:text-[var(--accent-color)] transition-all flex items-center justify-center gap-1.5">
                <i className="fa-solid fa-print text-[11px]"></i> Yazdır
              </button>
              <button onClick={() => handleDownload(showPreview)} className="flex-1 py-2 bg-[var(--bg-secondary)] text-[var(--text-secondary)] rounded-xl text-[11px] font-medium uppercase hover:bg-[var(--accent-muted)] hover:text-[var(--accent-color)] transition-all flex items-center justify-center gap-1.5">
                <i className="fa-solid fa-download text-[11px]"></i> İndir
              </button>
              {showPreview.type === 'worksheet' && (
                <button onClick={() => { onLoadMaterial?.(showPreview); setShowPreview(null); }} className="flex-1 py-2 bg-[var(--accent-color)] text-white rounded-xl text-[11px] font-medium uppercase hover:opacity-90 transition-all flex items-center justify-center gap-1.5">
                  <i className="fa-solid fa-arrow-right text-[11px]"></i> Etkinliğe Git
                </button>
              )}
              <button onClick={() => handleDelete(showPreview)} title="Sil" aria-label="Sil" className="w-9 py-2 bg-red-500/10 text-red-500 rounded-xl text-[11px] font-medium uppercase hover:bg-red-500/20 transition-all flex items-center justify-center">
                <i className="fa-solid fa-trash-can text-[11px]"></i>
              </button>
            </>
          ) : null
        }
      >
        {showPreview && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
                <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase">Oluşturulma</span>
                <p className="text-[12px] font-bold text-[var(--text-primary)] mt-1">{new Date(showPreview.createdAt).toLocaleDateString('tr-TR')}</p>
              </div>
              <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
                <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase">Tür</span>
                <p className="text-[12px] font-bold text-[var(--text-primary)] mt-1 uppercase">{getItemActivityType(showPreview)}</p>
              </div>
            </div>
            <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
              <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase">Kategori</span>
              <p className="text-[12px] font-bold text-[var(--text-primary)] mt-1">{getItemCategory(showPreview)}</p>
            </div>
            {showPreview.type === 'assessment' && (
              <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
                <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase">Öğrenci</span>
                <p className="text-[12px] font-bold text-[var(--text-primary)] mt-1">{showPreview.studentName}</p>
              </div>
            )}
            {showPreview.type === 'worksheet' && (() => {
              const worksheetData = showPreview.worksheetData;
              const pageCount = Array.isArray(worksheetData) ? worksheetData.length : 0;
              const firstPage = Array.isArray(worksheetData) ? worksheetData[0] : undefined;
              const firstTitle = firstPage && typeof firstPage.title === 'string' ? firstPage.title : '';
              const firstInstruction = firstPage && typeof firstPage.instruction === 'string' ? firstPage.instruction : '';
              return (
                <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
                  <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase">İçerik Önizleme</span>
                  {pageCount > 0 ? (
                    <div className="mt-2 space-y-1">
                      <p className="text-[12px] font-bold text-[var(--text-primary)]">
                        {firstTitle || `${getItemName(showPreview)} — 1. sayfa`}
                      </p>
                      {firstInstruction && (
                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed line-clamp-3">{firstInstruction}</p>
                      )}
                      <p className="text-[11px] text-[var(--text-muted)]">Toplam {pageCount} sayfa</p>
                    </div>
                  ) : (
                    <p className="text-[12px] font-bold text-amber-600 mt-2">Bu materyalin içeriği boş veya kayıtlı değil.</p>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </StudentModal>

      {/* Silme onayı */}
      <ConfirmDialog
        open={!!pendingDelete}
        title="Materyali Sil"
        description={
          pendingDelete
            ? `"${getItemName(pendingDelete)}" materyali geri dönüşüm kutusuna taşınacak. Devam edilsin mi?`
            : ''
        }
        confirmLabel="Sil"
        loading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
