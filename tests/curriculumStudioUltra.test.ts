import { describe, it, expect } from 'vitest';
import { Rating } from 'ts-fsrs';
import { scheduleAdaptiveReview, calibrateZpdWithGlicko } from '../src/services/curriculumAdaptiveService';
import { searchCurriculumItems } from '../src/services/curriculumSearchService';
import { exportCurriculumToIcs } from '../src/services/curriculumExportService';
import type { Curriculum } from '../src/types';

describe('Akıllı Müfredat Stüdyosu Ultra-Premium Servisleri', () => {
    it('ts-fsrs ile adaptif tekrar planlaması yapar', async () => {
        const res = await scheduleAdaptiveReview(null, Rating.Good);
        expect(res.nextIntervalDays).toBeGreaterThanOrEqual(1);
        expect(res.pedagogicalNote).toBeTruthy();
        expect(['Kolay', 'Orta', 'Zor']).toContain(res.recommendedDifficulty);
    });

    it('glicko2.ts ile ZPD ustalık kalibrasyonu yapar', () => {
        const res = calibrateZpdWithGlicko(1500, 200, 0.06, 'Orta', true);
        expect(res.studentRating).toBeGreaterThan(1500);
        expect(res.pedagogicalNote).toContain('ZPD kalibrasyonu güncellendi');
    });

    it('@orama/orama ile müfredat aktivitelerinde arama yapar', async () => {
        const results = await searchCurriculumItems('okuma', 5);
        expect(Array.isArray(results)).toBe(true);
        expect(results.length).toBeGreaterThan(0);
    });

    it('ts-ics ile KVKK uyumlu .ics takvim çıktısı üretir', () => {
        const mockCurriculum: Curriculum = {
            id: 'test-plan-1',
            studentName: 'Gizli Öğrenci Adı',
            age: 9,
            grade: '3. Sınıf',
            durationDays: 2,
            goals: ['Okuma akıcılığı'],
            weaknesses: [],
            interests: [],
            schedule: [
                {
                    day: 1,
                    focus: 'Fonolojik Farkındalık',
                    isCompleted: false,
                    activities: [
                        {
                            id: 'act-1',
                            activityId: 'SYLLABLE_TRAIN',
                            title: 'Hece Treni',
                            durationMinutes: 15,
                            difficultyLevel: 'Kolay',
                            goal: 'Heceleme',
                            status: 'pending',
                        },
                    ],
                },
            ],
            createdAt: new Date().toISOString(),
        };

        const icsText = exportCurriculumToIcs(mockCurriculum);
        expect(icsText).toContain('BEGIN:VCALENDAR');
        expect(icsText).toContain('BEGIN:VEVENT');
        expect(icsText).not.toContain('Gizli Öğrenci Adı'); // KVKK Madde 6 kontrolü
    });
});
