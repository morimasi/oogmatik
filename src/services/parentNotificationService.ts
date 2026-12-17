export interface WeeklyParentDigest {
  studentDisplayName: string;
  completedActivitiesCount: number;
  highlightSkill: string;
  encouragementMessage: string;
  generatedAt: string;
}

/**
 * Tanı koyucu dil kullanmadan, tamamen olumlu pekiştireç ve gelişim odaklı
 * haftalık veli bilgilendirme özeti üretir.
 */
export function buildPositiveParentDigest(
  studentFirstName: string,
  completedActivitiesCount: number,
  highlightSkill: string
): WeeklyParentDigest {
  const safeName = studentFirstName.trim() || 'Öğrencimiz';
  const encouragementMessage =
    completedActivitiesCount > 0
      ? `${safeName}, bu hafta ${completedActivitiesCount} etkinliği başarıyla tamamladı. Özellikle "${highlightSkill}" alanında istikrarlı bir gelişim gösterdi.`
      : `${safeName} ile bu hafta temel becerileri pekiştirmeye yönelik destekleyici çalışmalar planlandı.`;

  return {
    studentDisplayName: safeName,
    completedActivitiesCount,
    highlightSkill,
    encouragementMessage,
    generatedAt: new Date().toISOString(),
  };
}
