/**
 * BDMIND - Simplified Student Form
 * 2 adımlı akış: 5 zorunlu alan → isteğe bağlı alanlar.
 * Alan şeması ortak StudentForm bileşeninden gelir.
 */

import React, { useState } from 'react';
import type { Student } from '../../types';
import {
  StudentForm,
  sanitizeStudentFormValue,
  useStudentForm,
  validateStudentRequired,
} from './shared/StudentForm';

interface SimplifiedStudentFormProps {
  onSave: (student: Partial<Student>) => void;
  onCancel: () => void;
  initialData?: Partial<Student>;
}

export const SimplifiedStudentForm: React.FC<SimplifiedStudentFormProps> = ({
  onSave,
  onCancel,
  initialData,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { value, setValue, addTag, removeTag } = useStudentForm(initialData);

  const handleNext = () => {
    const nextErrors = validateStudentRequired(value);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      setStep(2);
    }
  };

  const handleSubmit = () => {
    const nextErrors = validateStudentRequired(value);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStep(1);
      return;
    }
    onSave({
      ...sanitizeStudentFormValue(value),
      avatar: initialData?.avatar || '',
    });
  };

  const _inputClass =
    'w-full px-4 py-3 rounded-xl border-2 outline-none transition-colors bg-[var(--surface-elevated)] border-[var(--border-color)] text-[var(--text-primary)]';

  return (
    <div className="p-6 font-['Lexend']" style={{ backgroundColor: 'var(--bg-paper)' }}>
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-black" style={{ color: 'var(--text-primary)' }}>
              {initialData ? 'Öğrenci Düzenle' : 'Yeni Öğrenci'}
            </h1>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-xl font-bold transition-colors hover:opacity-80"
              style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
            >
              <i className="fa-solid fa-times mr-2"></i>
              İptal
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex-1 h-2 rounded-full transition-colors"
              style={{ backgroundColor: step >= 1 ? 'var(--accent-color)' : 'var(--bg-secondary)' }}
            ></div>
            <div
              className="flex-1 h-2 rounded-full transition-colors"
              style={{ backgroundColor: step >= 2 ? 'var(--accent-color)' : 'var(--bg-secondary)' }}
            ></div>
          </div>
          <div className="flex justify-between mt-2 text-[12px] font-medium">
            <span style={{ color: step >= 1 ? 'var(--accent-color)' : 'var(--text-muted)' }}>
              1. Temel Bilgiler
            </span>
            <span style={{ color: step >= 2 ? 'var(--accent-color)' : 'var(--text-muted)' }}>
              2. Tamamlandı
            </span>
          </div>
        </div>

        <div
          className="rounded-3xl p-8 shadow-xl border-2"
          style={{ backgroundColor: 'var(--bg-paper)', borderColor: 'var(--border-color)' }}
        >
          {step === 1 ? (
            <>
              <h2 className="text-xl font-black mb-6" style={{ color: 'var(--text-primary)' }}>
                Temel Bilgiler (Zorunlu)
              </h2>
              <StudentForm
                value={value}
                onChange={setValue}
                addTag={addTag}
                removeTag={removeTag}
                section="required"
                errors={errors}
                showActions={false}
              />
              <div className="flex gap-4 mt-8">
                <button
                  type="button"
                  onClick={onCancel}
                  className="flex-1 px-6 py-4 rounded-xl font-bold transition-colors hover:opacity-80"
                  style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 px-6 py-4 rounded-xl text-white font-bold transition-colors shadow-lg hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-color)' }}
                >
                  İleri
                  <i className="fa-solid fa-arrow-right ml-2"></i>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-black mb-4" style={{ color: 'var(--text-primary)' }}>
                  Kayıt Özeti
                </h2>
                <div className="space-y-2 text-[13px]">
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Öğrenci Adı</span>
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {value.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Sınıf</span>
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {value.grade}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Veli</span>
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {value.parentName}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <h3 className="text-lg font-black mb-4" style={{ color: 'var(--text-primary)' }}>
                  Ek Bilgiler (İsteğe Bağlı)
                </h3>
                <StudentForm
                  value={value}
                  onChange={setValue}
                  addTag={addTag}
                  removeTag={removeTag}
                  section="optional"
                  showActions={false}
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-4 rounded-xl font-bold transition-colors hover:opacity-80"
                  style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                >
                  <i className="fa-solid fa-arrow-left mr-2"></i>
                  Geri
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="flex-1 px-6 py-4 rounded-xl text-white font-bold transition-colors shadow-lg hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-color)' }}
                >
                  <i className="fa-solid fa-check mr-2"></i>
                  Kaydet
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
