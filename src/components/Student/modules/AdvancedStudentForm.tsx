import React from 'react';
import { createAdvancedStudent, AdvancedStudent } from '../../../types/student-advanced';
import type { Student } from '../../../types';
import {
  StudentForm,
  sanitizeStudentFormValue,
  useStudentForm,
} from '../shared/StudentForm';

interface AdvancedStudentFormProps {
  onSave: (student: Partial<AdvancedStudent>) => void;
  onCancel: () => void;
}

/** Eski yönetici girişi için ortak StudentForm şemasını kullanan sarmalayıcı. */
export const AdvancedStudentForm: React.FC<AdvancedStudentFormProps> = ({ onSave, onCancel }) => {
  const { value, setValue, addTag, removeTag } = useStudentForm();

  const handleSubmit = () => {
    const data = sanitizeStudentFormValue(value);
    if (!data.name) return;
    const base: Student = {
      id: crypto.randomUUID(),
      teacherId: '',
      name: data.name,
      age: data.age ?? 8,
      grade: data.grade || '',
      avatar: data.avatar || '',
      diagnosis: data.diagnosis || [],
      interests: data.interests || [],
      strengths: data.strengths || [],
      weaknesses: data.weaknesses || [],
      learningStyle: data.learningStyle || 'Karma',
      parentName: data.parentName,
      contactPhone: data.contactPhone,
      contactEmail: data.contactEmail,
      notes: data.notes,
      createdAt: new Date().toISOString(),
    };
    onSave(createAdvancedStudent(base));
  };

  return (
    <div className="bg-[var(--bg-paper)] rounded-3xl p-8 border border-[var(--border-color)] shadow-2xl w-full max-w-4xl mx-auto my-8 font-['Lexend'] animate-in zoom-in-95 duration-300">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-black text-[var(--text-primary)] flex items-center gap-3">
          <span className="w-12 h-12 bg-[var(--accent-color)] rounded-2xl flex items-center justify-center text-white text-xl">
            <i className="fa-solid fa-user-plus"></i>
          </span>
          Yeni Öğrenci Kaydı
        </h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Kapat"
          className="w-10 h-10 rounded-full bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors"
        >
          <i className="fa-solid fa-xmark"></i>
        </button>
      </div>
      <StudentForm
        value={value}
        onChange={setValue}
        addTag={addTag}
        removeTag={removeTag}
        onSubmit={handleSubmit}
        onCancel={onCancel}
        submitLabel="Kaydı Tamamla"
      />
    </div>
  );
};
