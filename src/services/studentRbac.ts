import { AbilityBuilder, createMongoAbility, MongoAbility } from '@casl/ability';

export type StudentAction = 'read' | 'create' | 'update' | 'delete' | 'export';
export type StudentSubject =
  | 'StudentProfile'
  | 'ClinicalNotes'
  | 'BEP'
  | 'Analytics'
  | 'Financial'
  | 'Assignments'
  | 'all';

export type StudentAbility = MongoAbility<[StudentAction, StudentSubject]>;
export type PlatformRole = 'admin' | 'teacher' | 'parent' | 'student';

/**
 * KVKK Madde 6 ve MEB Özel Eğitim Yönetmeliği uyumlu ince taneli RBAC yetki matrisi.
 */
export function defineStudentAbilityFor(role: PlatformRole): StudentAbility {
  const { can, cannot, build } = new AbilityBuilder<StudentAbility>(createMongoAbility);

  if (role === 'admin') {
    can('read', 'all');
    can('create', 'all');
    can('update', 'all');
    can('delete', 'all');
    can('export', 'all');
  } else if (role === 'teacher') {
    can(['read', 'create', 'update'], 'StudentProfile');
    can(['read', 'create', 'update'], 'ClinicalNotes');
    can(['read', 'create', 'update', 'export'], 'BEP');
    can(['read', 'export'], 'Analytics');
    can(['read', 'create', 'update'], 'Assignments');
    cannot('delete', 'StudentProfile');
    cannot('read', 'Financial');
  } else if (role === 'parent') {
    can('read', 'StudentProfile');
    can('read', 'BEP');
    can('read', 'Analytics');
    can('read', 'Assignments');
    cannot('read', 'ClinicalNotes');
    cannot('export', 'ClinicalNotes');
  } else {
    can('read', 'Assignments');
  }

  return build();
}
