import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  Timestamp,
  deleteDoc,
  doc,
  QuerySnapshot,
  DocumentData,
  QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../../../services/firebaseClient';
import { useAuthStore } from '../../../store/useAuthStore';
import { useToastStore } from '../../../store/useToastStore';
import { logError } from '../../../utils/logger';
import { downloadFile, printHtmlDocument } from '../../../services/studentExportService';
import {
  buildAnonymizedClinicalNotesExport,
  buildClinicalNotesHtml,
  CATEGORY_LABELS,
  ClinicalNoteCategory,
  ClinicalNotePriority,
  ClinicalNoteRecord,
  collectNoteTags,
  filterAndSortNotes,
  normalizeClinicalNote,
  paginateNotes,
  PRIORITY_LABELS,
} from '../../../services/clinicalNotesService';
import { StudentModal } from '../shared/StudentModal';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { EmptyState } from '../shared/EmptyState';

interface ClinicalNotesModuleProps {
  studentId: string;
  studentName: string;
}

type CategoryFilter = ClinicalNoteCategory | 'all';
type PriorityFilter = ClinicalNotePriority | 'all';

const PAGE_SIZE = 6;

const CATEGORY_STYLE: Record<ClinicalNoteCategory, { icon: string; color: string; bg: string; border: string }> = {
  baseline: { icon: 'fa-flag-checkered', color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  progress: { icon: 'fa-chart-line', color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  goal: { icon: 'fa-bullseye', color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
};

const PRIORITY_STYLE: Record<ClinicalNotePriority, string> = {
  high: 'bg-rose-500/10 text-rose-500',
  medium: 'bg-amber-500/10 text-amber-500',
  low: 'bg-emerald-500/10 text-emerald-500',
};

interface NoteFormState {
  category: ClinicalNoteCategory;
  title: string;
  content: string;
  tags: string;
  priority: ClinicalNotePriority;
}

const EMPTY_FORM: NoteFormState = {
  category: 'progress',
  title: '',
  content: '',
  tags: '',
  priority: 'medium',
};

const parseTags = (value: string): string[] =>
  value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);

export const ClinicalNotesModule: React.FC<ClinicalNotesModuleProps> = ({ studentId, studentName }) => {
  const { user } = useAuthStore();
  const toast = useToastStore();
  const [allNotes, setAllNotes] = useState<ClinicalNoteRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedNote, setSelectedNote] = useState<ClinicalNoteRecord | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [form, setForm] = useState<NoteFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const authorName = user?.name || user?.email || 'Bilinmeyen';

  useEffect(() => {
    if (!studentId) {
      setAllNotes([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    const q = query(collection(db, 'clinical_notes'), where('studentId', '==', studentId));
    const unsub = onSnapshot(
      q,
      (snapshot: QuerySnapshot<DocumentData>) => {
        const notes = snapshot.docs.map((docSnap: QueryDocumentSnapshot<DocumentData>) =>
          normalizeClinicalNote(docSnap.data(), docSnap.id)
        );
        setAllNotes(notes);
        setLoading(false);
      },
      (err: Error) => {
        logError('Klinik notlar dinlenemedi', { error: err.message, context: 'ClinicalNotesModule-onSnapshot' });
        setError('Notlar yüklenemedi: ' + err.message);
        setLoading(false);
      }
    );

    return () => {
      unsub();
    };
  }, [studentId]);

  const tags = useMemo(() => collectNoteTags(allNotes), [allNotes]);

  const categoryCounts = useMemo<Record<CategoryFilter, number>>(() => {
    const counts: Record<CategoryFilter, number> = { all: allNotes.length, baseline: 0, progress: 0, goal: 0 };
    allNotes.forEach((note) => {
      counts[note.category] += 1;
    });
    return counts;
  }, [allNotes]);

  const filtered = useMemo(
    () =>
      filterAndSortNotes(allNotes, {
        category: activeCategory,
        priority: priorityFilter,
        tag: tagFilter,
        query: searchQuery,
      }),
    [allNotes, activeCategory, priorityFilter, tagFilter, searchQuery]
  );

  const { items: pagedNotes, safePage, totalPages } = useMemo(
    () => paginateNotes(filtered, page, PAGE_SIZE),
    [filtered, page]
  );

  useEffect(() => {
    setPage(1);
  }, [activeCategory, priorityFilter, tagFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingNoteId(null);
    setForm(EMPTY_FORM);
    setShowFormModal(true);
  };

  const openEditModal = (note: ClinicalNoteRecord) => {
    setEditingNoteId(note.id);
    setForm({
      category: note.category,
      title: note.title,
      content: note.content,
      tags: note.tags.join(', '),
      priority: note.priority,
    });
    setShowFormModal(true);
  };

  const handleSaveNote = async () => {
    const title = form.title.trim();
    const content = form.content.trim();
    if (!title || !content) {
      toast.error('Başlık ve içerik zorunludur.');
      return;
    }
    setSaving(true);
    setError(null);
    const fields = {
      category: form.category,
      title,
      content,
      tags: parseTags(form.tags),
      priority: form.priority,
    };
    const now = new Date().toISOString();
    const audit = { updatedAt: now, updatedBy: authorName };
    try {
      if (editingNoteId) {
        await updateDoc(doc(db, 'clinical_notes', editingNoteId), { ...fields, ...audit });
        if (selectedNote?.id === editingNoteId) {
          setSelectedNote({ ...selectedNote, ...fields, ...audit });
        }
        toast.success('Klinik not güncellendi.');
      } else {
        await addDoc(collection(db, 'clinical_notes'), {
          studentId,
          date: Timestamp.now(),
          author: authorName,
          createdAt: now,
          ...fields,
          ...audit,
        });
        toast.success('Klinik not eklendi.');
      }
      setShowFormModal(false);
      setEditingNoteId(null);
      setForm(EMPTY_FORM);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Kayıt hatası';
      logError('Klinik not kaydedilemedi', { error: msg, context: 'ClinicalNotesModule-save' });
      toast.error('Klinik not kaydedilemedi.');
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteNote = async () => {
    if (!pendingDeleteId) return;
    setDeleting(true);
    try {
      await deleteDoc(doc(db, 'clinical_notes', pendingDeleteId));
      if (selectedNote?.id === pendingDeleteId) setSelectedNote(null);
      setPendingDeleteId(null);
      toast.success('Klinik not silindi.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logError('Klinik not silinemedi', { error: msg, context: 'ClinicalNotesModule-delete' });
      toast.error('Klinik not silinemedi.');
      setError('Not silinemedi: ' + msg);
    } finally {
      setDeleting(false);
    }
  };

  const handlePrint = (notes: ClinicalNoteRecord[]) => {
    if (notes.length === 0) {
      toast.error('Yazdırılacak not yok.');
      return;
    }
    const ok = printHtmlDocument(buildClinicalNotesHtml(notes, studentId));
    if (!ok) toast.error('Yazdırma başlatılamadı.');
  };

  const handleDownload = (notes: ClinicalNoteRecord[]) => {
    const payload = buildAnonymizedClinicalNotesExport(notes, studentId);
    const ok = downloadFile(
      `klinik-notlar-${payload.studentRef}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
    if (ok) toast.success('Anonim notlar indirildi.');
    else toast.error('İndirme bu ortamda desteklenmiyor.');
  };

  const priorityBadge = (priority: ClinicalNotePriority) => (
    <span className={`text-[11px] font-semibold uppercase px-1.5 py-0.5 rounded ${PRIORITY_STYLE[priority]}`}>
      {PRIORITY_LABELS[priority]}
    </span>
  );

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-sm tracking-tight text-[var(--text-primary)] uppercase">Klinik Notlar</h3>
          <p className="text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-widest mt-0.5">
            {loading ? 'Yükleniyor...' : `${allNotes.length} not kaydı`}
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={openCreateModal}
            className="px-3 py-1.5 bg-[var(--accent-color)] text-white rounded-lg text-[11px] font-medium uppercase hover:opacity-90 transition-all flex items-center gap-1.5"
          >
            <i className="fa-solid fa-plus text-[11px]"></i> Yeni Not
          </button>
          <button
            type="button"
            onClick={() => handlePrint(filtered)}
            className="w-7 h-7 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-color)] transition-all"
            title="Yazdır"
            aria-label="Yazdır"
          >
            <i className="fa-solid fa-print text-[11px]"></i>
          </button>
          <button
            type="button"
            onClick={() => handleDownload(filtered)}
            className="w-7 h-7 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-color)] transition-all"
            title="İndir"
            aria-label="İndir"
          >
            <i className="fa-solid fa-download text-[11px]"></i>
          </button>
        </div>
      </div>

      <div className="flex bg-[var(--bg-secondary)] p-0.5 rounded-lg">
        {(
          [
            ['all', 'Tümü', 'fa-layer-group'],
            ['baseline', 'Başlangıç', 'fa-flag-checkered'],
            ['progress', 'İlerleme', 'fa-chart-line'],
            ['goal', 'Hedefler', 'fa-bullseye'],
          ] as [CategoryFilter, string, string][]
        ).map(([key, label, icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveCategory(key)}
            className={`flex-1 py-2 text-[11px] font-semibold uppercase tracking-wider rounded-md transition-all flex items-center justify-center gap-1.5 ${
              activeCategory === key
                ? 'bg-[var(--bg-paper)] shadow-sm text-[var(--accent-color)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            <i className={`fa-solid ${icon} text-[11px]`}></i>
            {label}
            <span className="opacity-50">({categoryCounts[key]})</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-2">
        <div className="relative flex-1">
          <i className="fa-solid fa-search absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] text-[11px]"></i>
          <input
            type="text"
            value={searchQuery}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
            placeholder="Başlık, içerik veya etiket ara..."
            aria-label="Klinik notlarda ara"
            className="w-full pl-8 pr-3 py-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl text-[12px] outline-none focus:ring-1 focus:ring-[var(--accent-color)]/50 text-[var(--text-primary)]"
          />
        </div>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
          aria-label="Öncelik filtresi"
          className="px-3 py-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl text-[11px] font-bold text-[var(--text-secondary)] outline-none cursor-pointer"
        >
          <option value="all">Tüm Öncelikler</option>
          <option value="high">Yüksek</option>
          <option value="medium">Orta</option>
          <option value="low">Düşük</option>
        </select>
        <select
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
          aria-label="Etiket filtresi"
          className="px-3 py-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl text-[11px] font-bold text-[var(--text-secondary)] outline-none cursor-pointer"
        >
          <option value="all">Tüm Etiketler</option>
          {tags.map((tag) => (
            <option key={tag} value={tag}>
              #{tag}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-[11px] text-rose-600 font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <svg className="animate-spin h-6 w-6 text-[var(--accent-color)]" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        </div>
      ) : (
        <div className="space-y-3">
          {pagedNotes.map((note) => {
            const config = CATEGORY_STYLE[note.category] || CATEGORY_STYLE.progress;
            return (
              <div
                key={note.id}
                className={`bg-[var(--bg-paper)] border rounded-xl p-3 transition-all hover:shadow-md cursor-pointer group ${config.border} hover:border-[var(--accent-color)]/30`}
                onClick={() => setSelectedNote(note)}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 ${config.bg} ${config.color} rounded-lg flex items-center justify-center shrink-0`}>
                    <i className={`fa-solid ${config.icon} text-sm`}></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase">{note.title}</h4>
                      {priorityBadge(note.priority)}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed">{note.content}</p>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <span className="text-[11px] text-[var(--text-muted)] font-medium">
                        <i className="fa-solid fa-calendar mr-1"></i>
                        {new Date(note.date).toLocaleDateString('tr-TR')}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] font-medium">
                        <i className="fa-solid fa-user mr-1"></i>
                        {note.author}
                      </span>
                      <div className="flex gap-1">
                        {note.tags.slice(0, 2).map((tag, i) => (
                          <span key={i} className="text-[11px] font-medium text-[var(--accent-color)] bg-[var(--accent-muted)] px-1.5 py-0.5 rounded">
                            {tag}
                          </span>
                        ))}
                        {note.tags.length > 2 && (
                          <span className="text-[11px] text-[var(--text-muted)]">+{note.tags.length - 2}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <i className="fa-solid fa-chevron-right text-[var(--text-muted)] text-[11px] mt-1 opacity-0 group-hover:opacity-100 transition-opacity"></i>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <EmptyState
          icon="fa-solid fa-notes-medical"
          title={allNotes.length === 0 ? 'Henüz klinik not yok' : 'Not bulunamadı'}
          description={
            allNotes.length === 0
              ? 'Yeni Not ile ilk klinik gözlemi ekleyin.'
              : 'Seçili filtre veya aramayla eşleşen not yok.'
          }
        />
      )}

      {!loading && filtered.length > 0 && totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, Math.min(p, totalPages) - 1))}
            disabled={safePage <= 1}
            className="px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[11px] font-bold text-[var(--text-secondary)] disabled:opacity-40"
          >
            <i className="fa-solid fa-chevron-left mr-1"></i> Önceki
          </button>
          <span className="text-[11px] font-bold text-[var(--text-muted)]">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, (Number.isFinite(p) ? p : safePage) + 1))}
            disabled={safePage >= totalPages}
            className="px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[11px] font-bold text-[var(--text-secondary)] disabled:opacity-40"
          >
            Sonraki <i className="fa-solid fa-chevron-right ml-1"></i>
          </button>
        </div>
      )}

      <StudentModal
        open={!!selectedNote}
        onClose={() => setSelectedNote(null)}
        title={selectedNote?.title || ''}
        subtitle={
          selectedNote
            ? new Date(selectedNote.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
            : undefined
        }
        icon={`fa-solid ${(selectedNote && CATEGORY_STYLE[selectedNote.category]?.icon) || 'fa-notes-medical'}`}
        footer={
          selectedNote ? (
            <>
              <button
                type="button"
                onClick={() => setPendingDeleteId(selectedNote.id)}
                className="w-9 py-2 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500/20 flex items-center justify-center"
                title="Sil"
                aria-label="Sil"
              >
                <i className="fa-solid fa-trash-can text-xs"></i>
              </button>
              <button
                type="button"
                onClick={() => handlePrint([selectedNote])}
                className="flex-1 py-2 bg-[var(--bg-secondary)] text-[var(--text-secondary)] rounded-xl text-[11px] font-medium uppercase hover:bg-[var(--accent-muted)] hover:text-[var(--accent-color)] transition-all flex items-center justify-center gap-1.5"
              >
                <i className="fa-solid fa-print text-xs"></i> Yazdır
              </button>
              <button
                type="button"
                onClick={() => handleDownload([selectedNote])}
                className="flex-1 py-2 bg-[var(--bg-secondary)] text-[var(--text-secondary)] rounded-xl text-[11px] font-medium uppercase hover:bg-[var(--accent-muted)] hover:text-[var(--accent-color)] transition-all flex items-center justify-center gap-1.5"
              >
                <i className="fa-solid fa-download text-xs"></i> İndir
              </button>
              <button
                type="button"
                onClick={() => openEditModal(selectedNote)}
                className="flex-1 py-2 bg-[var(--accent-color)] text-white rounded-xl text-[11px] font-medium uppercase hover:opacity-90 transition-all flex items-center justify-center gap-1.5"
              >
                <i className="fa-solid fa-pen text-xs"></i> Düzenle
              </button>
            </>
          ) : null
        }
      >
        {selectedNote && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              {priorityBadge(selectedNote.priority)}
              <span className="text-[11px] text-[var(--text-muted)] font-medium">
                <i className="fa-solid fa-user mr-1"></i>
                {selectedNote.author}
              </span>
              {selectedNote.updatedAt && (
                <span className="text-[11px] text-[var(--text-muted)] font-medium">
                  <i className="fa-solid fa-clock-rotate-left mr-1"></i>
                  Güncellendi: {new Date(selectedNote.updatedAt).toLocaleDateString('tr-TR')}
                </span>
              )}
            </div>
            <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                {selectedNote.content}
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {selectedNote.tags.map((tag: string, i: number) => (
                <span key={i} className="px-1.5 py-0.5 bg-[var(--bg-secondary)] text-[var(--text-muted)] text-[11px] rounded uppercase font-medium">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </StudentModal>

      <StudentModal
        open={showFormModal}
        onClose={() => {
          if (!saving) {
            setShowFormModal(false);
            setEditingNoteId(null);
          }
        }}
        title={editingNoteId ? 'Klinik Notu Düzenle' : 'Yeni Klinik Not'}
        subtitle={studentName ? `${studentName} için klinik gözlem` : undefined}
        icon="fa-solid fa-notes-medical"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setShowFormModal(false);
                setEditingNoteId(null);
              }}
              disabled={saving}
              className="px-4 py-2 text-[var(--text-muted)] font-medium text-[11px] rounded-lg hover:bg-[var(--bg-secondary)] transition-all disabled:opacity-50"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={handleSaveNote}
              disabled={saving || !form.title.trim() || !form.content.trim()}
              className="px-4 py-2 bg-[var(--accent-color)] text-white font-medium text-[11px] rounded-lg hover:opacity-90 transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving ? (
                'Kaydediliyor...'
              ) : (
                <>
                  <i className="fa-solid fa-save text-xs"></i> {editingNoteId ? 'Güncelle' : 'Kaydet'}
                </>
              )}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium text-[var(--text-muted)] uppercase mb-1.5">Kategori</label>
            <div className="flex gap-2">
              {(['baseline', 'progress', 'goal'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, category: cat }))}
                  className={`flex-1 py-2 rounded-lg text-[11px] font-medium uppercase transition-all flex items-center justify-center gap-1.5 ${
                    form.category === cat
                      ? `${CATEGORY_STYLE[cat].bg} ${CATEGORY_STYLE[cat].color} border ${CATEGORY_STYLE[cat].border}`
                      : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-[var(--border-color)]'
                  }`}
                >
                  <i className={`fa-solid ${CATEGORY_STYLE[cat].icon} text-xs`}></i>
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="clinical-note-title" className="block text-[11px] font-medium text-[var(--text-muted)] uppercase mb-1.5">
              Başlık
            </label>
            <input
              id="clinical-note-title"
              type="text"
              value={form.title}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-[12px] text-[var(--text-primary)] focus:border-[var(--accent-color)] transition-all"
              placeholder="Not başlığı..."
            />
          </div>
          <div>
            <label htmlFor="clinical-note-content" className="block text-[11px] font-medium text-[var(--text-muted)] uppercase mb-1.5">
              İçerik
            </label>
            <textarea
              id="clinical-note-content"
              value={form.content}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setForm((prev) => ({ ...prev, content: e.target.value }))
              }
              className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-[12px] text-[var(--text-primary)] focus:border-[var(--accent-color)] h-32 transition-all resize-none"
              placeholder="Klinik gözlem notları..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[var(--text-muted)] uppercase mb-1.5">Öncelik</label>
            <div className="flex gap-2">
              {(['low', 'medium', 'high'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, priority: p }))}
                  className={`flex-1 py-2 rounded-lg text-[11px] font-medium uppercase transition-all border ${
                    form.priority === p
                      ? 'bg-[var(--accent-muted)] border-[var(--accent-color)] text-[var(--accent-color)]'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border-[var(--border-color)]'
                  }`}
                >
                  {PRIORITY_LABELS[p]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="clinical-note-tags" className="block text-[11px] font-medium text-[var(--text-muted)] uppercase mb-1.5">
              Etiketler (virgülle ayırın)
            </label>
            <input
              id="clinical-note-tags"
              type="text"
              value={form.tags}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, tags: e.target.value }))}
              className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-[12px] text-[var(--text-primary)] focus:border-[var(--accent-color)] transition-all"
              placeholder="örn: okuma, odaklanma, sosyal..."
            />
          </div>
        </div>
      </StudentModal>

      <ConfirmDialog
        open={!!pendingDeleteId}
        title="Klinik Notu Sil"
        description="Bu klinik notu kalıcı olarak silinecek. Devam edilsin mi?"
        confirmLabel="Sil"
        loading={deleting}
        onConfirm={confirmDeleteNote}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
};
