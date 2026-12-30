import React, { useState, useEffect } from 'react';
import { CheckCircle, Search, Users, Calendar } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../services/firebaseClient';
import { useAssignmentStore } from '../../store/useAssignmentStore';
import { useStudentStore } from '../../store/useStudentStore';
import { useAuthStore } from '../../store/useAuthStore';
import { Student } from '../../types';
import { useToastStore } from '../../store/useToastStore';
import { logError } from '../../utils/logger';
import { StudentModal } from './shared/StudentModal';

export const AssignModal: React.FC = () => {
  const { isAssignModalOpen, activeWorksheetId, setIsAssignModalOpen, createAssignment } = useAssignmentStore();
  const { students, fetchStudents } = useStudentStore();
  const { user } = useAuthStore();
  const { error } = useToastStore();

  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dueDate, setDueDate] = useState('');

  // Sadece öğretmen kendi öğrencilerini listeler
  useEffect(() => {
    if (user?.id && isAssignModalOpen) {
      const isAdmin = user.role === 'superadmin' || user.role === 'admin';
      const unsubscribe = fetchStudents(user.id, isAdmin);
      return () => unsubscribe();
    }
  }, [user?.id, user?.role, fetchStudents, isAssignModalOpen]);

  // Modal kapandığında state temizle
  useEffect(() => {
    if (!isAssignModalOpen) {
      setSelectedStudents(new Set());
      setSearchTerm('');
      setDueDate('');
    }
  }, [isAssignModalOpen]);

  if (!isAssignModalOpen || !activeWorksheetId) return null;

  const filteredStudents = students.filter((s: Student) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleStudent = (id: string) => {
    const newSet = new Set(selectedStudents);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedStudents(newSet);
  };

  const selectAll = () => {
    if (selectedStudents.size === filteredStudents.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(filteredStudents.map((s: Student) => s.id)));
    }
  };

  const handleAssign = async () => {
    if (selectedStudents.size === 0) {
      error('Lütfen en az bir öğrenci seçin.');
      return;
    }
    if (!user?.id) return;

    setIsSubmitting(true);
    const studentIds = Array.from(selectedStudents);
    const success = await createAssignment({
      studentIds,
      worksheetId: activeWorksheetId,
      dueDate: dueDate || undefined
    }, user.id);

    if (success) {
      // Worksheet'in Materyaller sekmesinde gorunmesi icin studentId ata
      try {
        const wsRef = doc(db, 'saved_worksheets', activeWorksheetId);
        await updateDoc(wsRef, { studentId: studentIds[0] });
      } catch (e) {
        logError('Worksheet studentId güncellenemedi', { error: e instanceof Error ? e.message : String(e), context: 'AssignModal' });
      }
      setIsAssignModalOpen(false);
    }
    setIsSubmitting(false);
  };

  return (
    <StudentModal
      open={isAssignModalOpen && !!activeWorksheetId}
      onClose={() => setIsAssignModalOpen(false)}
      title="Öğrenciye Ata"
      subtitle="Bu çalışmayı belirlediğiniz öğrencilere gönderin."
      icon="fa-solid fa-paper-plane"
      size="lg"
      footer={
        <div className="flex justify-end gap-2 w-full">
          <button
            onClick={() => setIsAssignModalOpen(false)}
            className="px-4 py-2.5 rounded-xl text-[12px] font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors"
          >
            İptal
          </button>
          <button
            onClick={handleAssign}
            disabled={selectedStudents.size === 0 || isSubmitting}
            className="px-5 py-2.5 rounded-xl text-[12px] font-bold text-white bg-[var(--accent-color)] hover:opacity-90 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <i className="fa-solid fa-spinner fa-spin text-xs"></i>
                Atanıyor...
              </>
            ) : (
              `Gönder (${selectedStudents.size} Öğrenci)`
            )}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={16} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Öğrenci ara..."
              className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl py-2.5 pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/40"
            />
          </div>
          <button
            onClick={selectAll}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[var(--bg-secondary)] hover:bg-[var(--accent-muted)] border border-[var(--border-color)] rounded-xl text-[12px] font-bold text-[var(--text-secondary)] transition-colors whitespace-nowrap"
          >
            <Users size={16} />
            {selectedStudents.size === filteredStudents.length && filteredStudents.length > 0 ? 'Seçimi Temizle' : 'Tümünü Seç'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 p-2">
          {filteredStudents.length === 0 ? (
            <div className="col-span-full py-8 text-center text-[12px] text-[var(--text-muted)]">
              Öğrenci bulunamadı.
            </div>
          ) : (
            filteredStudents.map((student: Student) => (
              <button
                type="button"
                key={student.id}
                onClick={() => toggleStudent(student.id)}
                aria-pressed={selectedStudents.has(student.id)}
                className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border text-left ${
                  selectedStudents.has(student.id)
                    ? 'bg-[var(--accent-muted)] border-[var(--accent-color)]/60'
                    : 'bg-[var(--bg-paper)] border-[var(--border-color)] hover:border-[var(--accent-color)]/40'
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                  selectedStudents.has(student.id) ? 'bg-[var(--accent-color)] border-[var(--accent-color)]' : 'border-[var(--border-color)]'
                }`}>
                  {selectedStudents.has(student.id) && <CheckCircle size={14} className="text-white" />}
                </div>

                {student.avatar && (
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-[var(--border-color)]">
                    <img src={student.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  </div>
                )}

                <div className="flex-1 truncate">
                  <p className="font-bold text-[13px] text-[var(--text-primary)] truncate">{student.name}</p>
                  {student.grade && <p className="text-[11px] text-[var(--text-muted)] truncate">{student.grade}</p>}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="space-y-2">
          <label className="text-[12px] font-bold text-[var(--text-secondary)] flex items-center gap-2">
            <Calendar size={15} />
            Bitiş Tarihi (İsteğe Bağlı)
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl p-3 text-[13px] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/40"
          />
        </div>
      </div>
    </StudentModal>
  );
};
