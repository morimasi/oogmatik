import React, { useCallback, useId, useState } from 'react';
import type { Student } from '../../../types';

export const GRADES = [
  'Okul Öncesi',
  '1. Sınıf',
  '2. Sınıf',
  '3. Sınıf',
  '4. Sınıf',
  '5. Sınıf',
  '6. Sınıf',
  '7. Sınıf',
  '8. Sınıf',
  'Lise Hazırlık',
  '9. Sınıf',
];

export const DIAGNOSIS_OPTIONS = [
  'Disleksi (Okuma Güçlüğü)',
  'Diskalkuli (Matematik Güçlüğü)',
  'DEHB (Dikkat Eksikliği)',
  'Disgrafi (Yazma Güçlüğü)',
  'Genel Öğrenme Güçlüğü',
  'Otizm Spektrum Bozukluğu',
  'Üstün Yetenekli',
  'Dil ve Konuşma Güçlüğü',
];

export const LEARNING_STYLES = ['Görsel', 'İşitsel', 'Kinestetik', 'Karma'] as const;

export type StudentFormValue = Partial<Student>;

export type StudentFormSection = 'all' | 'required' | 'optional';

const emptyValue = (initialData?: Partial<Student>): StudentFormValue => ({
  name: '',
  age: 8,
  grade: '2. Sınıf',
  diagnosis: [],
  interests: [],
  strengths: [],
  weaknesses: [],
  notes: '',
  learningStyle: 'Karma',
  parentName: '',
  contactPhone: '',
  contactEmail: '',
  ...initialData,
});

export const useStudentForm = (initialData?: Partial<Student>) => {
  const [value, setValue] = useState<StudentFormValue>(() => emptyValue(initialData));
  const addTag = useCallback((field: 'interests' | 'strengths' | 'weaknesses', raw: string) => {
    const tag = raw.trim();
    if (!tag) return;
    setValue((prev) => {
      const list = prev[field] || [];
      if (list.includes(tag)) return prev;
      return { ...prev, [field]: [...list, tag] };
    });
  }, []);
  const removeTag = useCallback((field: 'interests' | 'strengths' | 'weaknesses', tag: string) => {
    setValue((prev) => ({ ...prev, [field]: (prev[field] || []).filter((item) => item !== tag) }));
  }, []);
  return { value, setValue, addTag, removeTag };
};

export const validateStudentRequired = (value: StudentFormValue): Record<string, string> => {
  const errors: Record<string, string> = {};
  if (!value.name || value.name.trim().length < 2) errors.name = 'İsim en az 2 karakter olmalı';
  if (!value.grade || !value.grade.trim()) errors.grade = 'Sınıf gereklidir';
  if (!value.parentName || !value.parentName.trim()) errors.parentName = 'Veli adı gereklidir';
  const phone = value.contactPhone || '';
  if (!phone.trim()) errors.contactPhone = 'Veli telefonu gereklidir';
  else if (!/^[\d\s\-+()]+$/.test(phone)) errors.contactPhone = 'Geçerli bir telefon numarası girin';
  if (!value.diagnosis || value.diagnosis.length === 0) errors.diagnosis = 'En az bir tanı seçiniz';
  return errors;
};

export const sanitizeStudentFormValue = (value: StudentFormValue): Partial<Student> => ({
  ...value,
  name: (value.name || '').trim(),
  grade: (value.grade || '').trim(),
  parentName: (value.parentName || '').trim() || undefined,
  contactPhone: (value.contactPhone || '').trim() || undefined,
  contactEmail: (value.contactEmail || '').trim() || undefined,
  notes: (value.notes || '').trim() || undefined,
  diagnosis: value.diagnosis || [],
  interests: value.interests || [],
  strengths: value.strengths || [],
  weaknesses: value.weaknesses || [],
});

interface TagFieldProps {
  label: string;
  field: 'interests' | 'strengths' | 'weaknesses';
  value: string[];
  onAdd: (field: 'interests' | 'strengths' | 'weaknesses', raw: string) => void;
  onRemove: (field: 'interests' | 'strengths' | 'weaknesses', tag: string) => void;
  placeholder: string;
  tone: string;
  inputClassName: string;
}

const TagField: React.FC<TagFieldProps> = ({
  label,
  field,
  value,
  onAdd,
  onRemove,
  placeholder,
  tone,
  inputClassName,
}) => {
  const [draft, setDraft] = useState('');
  const commit = () => {
    if (!draft.trim()) return;
    onAdd(field, draft);
    setDraft('');
  };
  return (
    <div>
      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase mb-1.5">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            }
          }}
          placeholder={placeholder}
          className={inputClassName}
        />
        <button
          type="button"
          onClick={commit}
          aria-label={`${label} ekle`}
          className="px-3 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)]"
        >
          <i className="fa-solid fa-plus text-[11px]"></i>
        </button>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {value.map((tag) => (
            <span key={tag} className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 ${tone}`}>
              {tag}
              <button
                type="button"
                onClick={() => onRemove(field, tag)}
                aria-label={`${tag} kaldır`}
                className="hover:opacity-70"
              >
                <i className="fa-solid fa-times text-[11px]"></i>
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export interface StudentFormProps {
  value: StudentFormValue;
  onChange: (next: StudentFormValue) => void;
  addTag: (field: 'interests' | 'strengths' | 'weaknesses', raw: string) => void;
  removeTag: (field: 'interests' | 'strengths' | 'weaknesses', tag: string) => void;
  section?: StudentFormSection;
  compact?: boolean;
  errors?: Record<string, string>;
  showActions?: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onSubmit?: () => void;
  onCancel?: () => void;
  formId?: string;
}

/** Tüm öğrenci formları için tek alan şeması: 5 zorunlu alan + isteğe bağlı alanlar. */
export const StudentForm: React.FC<StudentFormProps> = ({
  value,
  onChange,
  addTag,
  removeTag,
  section = 'all',
  compact = false,
  errors = {},
  showActions = true,
  submitLabel = 'Kaydet',
  cancelLabel = 'İptal',
  busy = false,
  onSubmit,
  onCancel,
  formId,
}) => {
  const [diagnosisDraft, setDiagnosisDraft] = useState('');
  const idPrefix = useId();
  const fieldId = (name: string) => `${idPrefix}-${name}`;

  const inputClass = `w-full px-4 py-3 rounded-xl border-2 outline-none transition-colors bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] ${
    compact ? 'text-[13px] py-2' : 'text-[14px]'
  }`;
  const labelClass = 'block text-[11px] font-bold text-[var(--text-muted)] uppercase mb-1.5';
  const errorClass = 'mt-1 text-[11px] text-rose-500 font-medium';

  const update = <K extends keyof Student>(key: K, next: Student[K] | undefined) =>
    onChange({ ...value, [key]: next });
  const isRequiredStep = section === 'required';

  const addDiagnosis = () => {
    const item = diagnosisDraft.trim();
    if (!item) return;
    const current = value.diagnosis || [];
    if (!current.includes(item)) onChange({ ...value, diagnosis: [...current, item] });
    setDiagnosisDraft('');
  };

  const removeDiagnosis = (item: string) => {
    onChange({ ...value, diagnosis: (value.diagnosis || []).filter((d) => d !== item) });
  };

  const showRequired = section === 'all' || isRequiredStep;
  const showOptional = section === 'all' || section === 'optional';

  return (
    <form
      id={formId}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className="space-y-4"
    >
      {showRequired && (
        <>
          <div>
            <label htmlFor={fieldId('name')} className={labelClass}>
              Ad Soyad <span className="text-rose-500">*</span>
            </label>
            <input
              id={fieldId('name')}
              type="text"
              value={value.name || ''}
              onChange={(e) => update('name', e.target.value)}
              className={inputClass}
              placeholder="Örn: Ali Yılmaz"
            />
            {errors.name && <p className={errorClass}>{errors.name}</p>}
          </div>

          <div className={compact ? 'space-y-4' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}>
            <div>
              <label htmlFor={fieldId('grade')} className={labelClass}>
                Sınıf <span className="text-rose-500">*</span>
              </label>
              <select
                id={fieldId('grade')}
                value={value.grade || ''}
                onChange={(e) => update('grade', e.target.value)}
                className={`${inputClass} cursor-pointer`}
              >
                <option value="">Sınıf Seçin...</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
                {value.grade && !GRADES.includes(value.grade) && <option value={value.grade}>{value.grade}</option>}
              </select>
              {errors.grade && <p className={errorClass}>{errors.grade}</p>}
            </div>
            <div>
              <label htmlFor={fieldId('parent')} className={labelClass}>
                Veli Adı Soyadı {isRequiredStep && <span className="text-rose-500">*</span>}
              </label>
              <input
                id={fieldId('parent')}
                type="text"
                value={value.parentName || ''}
                onChange={(e) => update('parentName', e.target.value)}
                className={inputClass}
                placeholder="Örn: Mehmet Yılmaz"
              />
              {errors.parentName && <p className={errorClass}>{errors.parentName}</p>}
            </div>
            <div>
              <label htmlFor={fieldId('phone')} className={labelClass}>
                Veli Telefon {isRequiredStep && <span className="text-rose-500">*</span>}
              </label>
              <input
                id={fieldId('phone')}
                type="tel"
                value={value.contactPhone || ''}
                onChange={(e) => update('contactPhone', e.target.value)}
                className={inputClass}
                placeholder="Örn: 0555 123 4567"
              />
              {errors.contactPhone && <p className={errorClass}>{errors.contactPhone}</p>}
            </div>
            <div>
              <label htmlFor={fieldId('diagnosis')} className={labelClass}>
                Tanı / Destek İhtiyacı {isRequiredStep && <span className="text-rose-500">*</span>}
              </label>
              <div className="flex gap-2">
                <select
                  id={fieldId('diagnosis')}
                  value=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    onChange({
                      ...value,
                      diagnosis: [...(value.diagnosis || []), e.target.value],
                    });
                  }}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="">Tanı Seçin...</option>
                  {DIAGNOSIS_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 mt-2">
                <input
                  type="text"
                  value={diagnosisDraft}
                  onChange={(e) => setDiagnosisDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addDiagnosis();
                    }
                  }}
                  placeholder="Özel tanı ekle..."
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={addDiagnosis}
                  aria-label="Tanı ekle"
                  className="px-4 rounded-xl text-white font-bold bg-[var(--accent-color)] hover:opacity-90"
                >
                  <i className="fa-solid fa-plus"></i>
                </button>
              </div>
              {(value.diagnosis || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(value.diagnosis || []).map((item) => (
                    <span
                      key={item}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--accent-muted)] text-[var(--accent-color)] flex items-center gap-1.5"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => removeDiagnosis(item)}
                        aria-label={`${item} kaldır`}
                        className="hover:opacity-70"
                      >
                        <i className="fa-solid fa-times text-[11px]"></i>
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {errors.diagnosis && <p className={errorClass}>{errors.diagnosis}</p>}
            </div>
          </div>
        </>
      )}

      {showOptional && (
        <>
          <div className={compact ? 'space-y-4' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}>
            <div>
              <label htmlFor={fieldId('age')} className={labelClass}>
                Yaş
              </label>
              <input
                id={fieldId('age')}
                type="number"
                min={4}
                max={18}
                value={value.age ?? 8}
                onChange={(e) => update('age', Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={fieldId('email')} className={labelClass}>
                Veli E-posta
              </label>
              <input
                id={fieldId('email')}
                type="email"
                value={value.contactEmail || ''}
                onChange={(e) => update('contactEmail', e.target.value)}
                className={inputClass}
                placeholder="veli@email.com"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Öğrenme Stili</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {LEARNING_STYLES.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => update('learningStyle', style)}
                  className={`py-2 rounded-xl border-2 text-[11px] font-bold transition-all ${
                    value.learningStyle === style
                      ? 'border-[var(--accent-color)] bg-[var(--accent-muted)] text-[var(--accent-color)]'
                      : 'border-[var(--border-color)] text-[var(--text-muted)]'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div className={compact ? 'space-y-4' : 'grid grid-cols-1 md:grid-cols-3 gap-4'}>
            <TagField
              label="İlgi Alanları"
              field="interests"
              value={value.interests || []}
              onAdd={addTag}
              onRemove={removeTag}
              placeholder="Örn: Uzay"
              tone="bg-emerald-500/10 text-emerald-600"
              inputClassName={inputClass}
            />
            <TagField
              label="Güçlü Yönler"
              field="strengths"
              value={value.strengths || []}
              onAdd={addTag}
              onRemove={removeTag}
              placeholder="Örn: Görsel hafıza"
              tone="bg-blue-500/10 text-blue-600"
              inputClassName={inputClass}
            />
            <TagField
              label="Destek İhtiyaçları"
              field="weaknesses"
              value={value.weaknesses || []}
              onAdd={addTag}
              onRemove={removeTag}
              placeholder="Örn: b/d harfleri"
              tone="bg-rose-500/10 text-rose-600"
              inputClassName={inputClass}
            />
          </div>

          <div>
            <label htmlFor={fieldId('notes')} className={labelClass}>
              Notlar
            </label>
            <textarea
              id={fieldId('notes')}
              value={value.notes || ''}
              onChange={(e) => update('notes', e.target.value)}
              rows={compact ? 3 : 4}
              className={`${inputClass} resize-none`}
              placeholder="Öğrenci hakkında not ekleyin..."
            />
          </div>
        </>
      )}

      {showActions && (
        <div className="flex justify-end gap-2 pt-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="px-4 py-2 bg-[var(--bg-secondary)] text-[var(--text-secondary)] rounded-xl text-[12px] font-bold disabled:opacity-50"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 bg-[var(--accent-color)] text-white rounded-xl text-[12px] font-bold flex items-center gap-2 disabled:opacity-50"
          >
            <i className="fa-solid fa-check text-xs"></i> {busy ? 'Kaydediliyor...' : submitLabel}
          </button>
        </div>
      )}
    </form>
  );
};
