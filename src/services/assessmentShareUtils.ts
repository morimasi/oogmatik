import type { AssessmentReport, SavedAssessment } from '../types';

export type SharedAssessmentData = Pick<SavedAssessment, 'studentName' | 'gender' | 'age' | 'grade' | 'report'>;

const redactStudentName = (value: unknown, studentName: string): unknown => {
  if (typeof value === 'string') {
    const escapedName = studentName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return escapedName
      ? value.replace(new RegExp(escapedName, 'gi'), 'Anonim Öğrenci')
      : value;
  }
  if (Array.isArray(value)) return value.map((item) => redactStudentName(item, studentName));
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, redactStudentName(item, studentName)])
    );
  }
  return value;
};

export const sanitizeAssessmentForSharing = (assessment: SavedAssessment): SharedAssessmentData => ({
  studentName: 'Anonim Öğrenci',
  gender: assessment.gender,
  age: assessment.age,
  grade: assessment.grade,
  report: redactStudentName(assessment.report, assessment.studentName) as AssessmentReport,
});
