import React, { useState } from 'react';
import { Student } from '../../../types';
import { StudentModal } from '../shared/StudentModal';
import { useToastStore } from '../../../store/useToastStore';
import {
  StudentForm,
  sanitizeStudentFormValue,
  useStudentForm,
  validateStudentRequired,
} from '../shared/StudentForm';

interface StudentAddEditModalProps {
  initialData?: Partial<Student>;
  onClose: () => void;
  onSave: (data: Partial<Student>) => Promise<void>;
}

/** Öğrenci ekle/düzenle modalı: alanlar ortak StudentForm şemasından gelir. */
export const StudentAddEditModal: React.FC<StudentAddEditModalProps> = ({
  initialData,
  onClose,
  onSave,
}) => {
  const { value, setValue, addTag, removeTag } = useStudentForm(initialData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    const validation = validateStudentRequired(value);
    // Düzenlemede yalnızca ad zorunludur; yeni kayıtta 5 zorunlu alan istenir.
    const requiredErrors = initialData?.id
      ? validation.name
        ? { name: validation.name }
        : {}
      : validation;
    setErrors(requiredErrors);
    if (Object.keys(requiredErrors).length > 0) {
      useToastStore.getState().error(Object.values(requiredErrors)[0]);
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave({
        ...sanitizeStudentFormValue(value),
        ...(initialData?.id ? { id: initialData.id } : {}),
      });
      onClose();
    } catch (err: unknown) {
      useToastStore
        .getState()
        .error(`Kayıt hatası: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <StudentModal
      open
      onClose={isSubmitting ? () => undefined : onClose}
      title={initialData?.id ? 'Öğrenci Düzenle' : 'Yeni Öğrenci Kaydı'}
      subtitle="Temel bilgiler, tanı ve isteğe bağlı profil alanları"
      icon="fa-solid fa-user-graduate"
      size="lg"
      footer={
        <div className="flex justify-end gap-3 w-full">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-6 py-2.5 text-[var(--text-muted)] font-bold hover:bg-[var(--bg-secondary)] rounded-xl transition-colors disabled:opacity-50 text-[12px]"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            form="student-modal-form"
            disabled={isSubmitting}
            className="px-8 py-2.5 bg-[var(--accent-color)] hover:opacity-90 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50 text-[12px]"
          >
            {isSubmitting ? (
              <>
                <i className="fa-solid fa-spinner fa-spin"></i> Kaydediliyor...
              </>
            ) : (
              <>
                <i className="fa-solid fa-save"></i> Kaydet
              </>
            )}
          </button>
        </div>
      }
    >
      <div className="p-6">
        <StudentForm
          formId="student-modal-form"
          value={value}
          onChange={setValue}
          addTag={addTag}
          removeTag={removeTag}
          errors={errors}
          showActions={false}
          onSubmit={handleSubmit}
          busy={isSubmitting}
        />
      </div>
    </StudentModal>
  );
};
