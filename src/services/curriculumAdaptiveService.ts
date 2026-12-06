import { fsrs, createEmptyCard, Rating, type Card, type Grade } from 'ts-fsrs';
import { Glicko2 } from 'glicko2.ts';
import { AppError } from '../utils/AppError.js';
import type { Difficulty } from '../types/common.js';

export interface AdaptiveReviewResult {
    nextIntervalDays: number;
    nextReviewDate: string;
    updatedCard: Card;
    recommendedDifficulty: Difficulty;
    pedagogicalNote: string;
}

export interface ZpdCalibrationResult {
    studentRating: number;
    ratingDeviation: number;
    volatility: number;
    recommendedDifficulty: Difficulty;
    pedagogicalNote: string;
}

/**
 * ts-fsrs kullanarak öğrencinin bir aktivitedeki performansına göre
 * bir sonraki ideal tekrar gününü ve ZPD zorluk seviyesini hesaplar.
 */
export async function scheduleAdaptiveReview(
    currentCard: Card | null,
    rating: Rating,
    now: Date = new Date()
): Promise<AdaptiveReviewResult> {
    try {
        const scheduler = fsrs({
            request_retention: 0.9,
            maximum_interval: 30,
            enable_fuzz: true,
        });

        const baseCard = currentCard ?? createEmptyCard(now);
        const grade: Grade = rating === Rating.Manual ? Rating.Good : rating;
        const result = scheduler.next(baseCard, now, grade);
        const dueTime = result.card.due.getTime();
        const diffDays = Math.max(1, Math.round((dueTime - now.getTime()) / (1000 * 60 * 60 * 24)));

        const recommendedDifficulty: Difficulty =
            rating === Rating.Again || rating === Rating.Hard
                ? 'Kolay'
                : rating === Rating.Easy
                  ? 'Zor'
                  : 'Orta';

        const pedagogicalNote =
            rating === Rating.Again || rating === Rating.Hard
                ? 'Öğrencinin özgüvenini korumak için pekiştirme adımı 1-2 gün sonraya planlandı.'
                : 'ZPD eşiği dengeli ilerliyor; sarmal öğrenme döngüsü bir sonraki adıma hazır.';

        return {
            nextIntervalDays: diffDays,
            nextReviewDate: result.card.due.toISOString(),
            updatedCard: result.card,
            recommendedDifficulty,
            pedagogicalNote,
        };
    } catch (error) {
        throw new AppError(
            'Adaptif tekrar planlaması hesaplanırken bir hata oluştu.',
            'ADAPTIVE_SCHEDULE_ERROR',
            500,
            { cause: String(error) }
        );
    }
}

/**
 * Glicko-2 algoritması ile öğrencinin alan bazlı ustalık seviyesini (Rating)
 * ve aktivite zorluk kalibrasyonunu hesaplar.
 */
export function calibrateZpdWithGlicko(
    currentRating: number,
    currentRd: number,
    currentVol: number,
    activityDifficulty: Difficulty,
    success: boolean
): ZpdCalibrationResult {
    try {
        const glicko = new Glicko2({
            tau: 0.5,
            rating: 1500,
            rd: 200,
            vol: 0.06,
        });

        const student = glicko.makePlayer(currentRating, currentRd, currentVol);
        const activityRatingMap: Record<Difficulty, number> = {
            Kolay: 1350,
            Orta: 1500,
            Zor: 1680,
        };
        const activityNode = glicko.makePlayer(activityRatingMap[activityDifficulty], 50, 0.06);

        glicko.updateRatings([[student, activityNode, success ? 1 : 0]]);

        const newRating = Math.round(student.getRating());
        const newRd = Math.round(student.getRd());
        const newVol = Number(student.getVol().toFixed(4));

        const recommendedDifficulty: Difficulty =
            newRating < 1420 ? 'Kolay' : newRating > 1600 ? 'Zor' : 'Orta';

        return {
            studentRating: newRating,
            ratingDeviation: newRd,
            volatility: newVol,
            recommendedDifficulty,
            pedagogicalNote: `ZPD kalibrasyonu güncellendi (Önerilen seviye: ${recommendedDifficulty}).`,
        };
    } catch (error) {
        throw new AppError(
            'ZPD ustalık kalibrasyonu hesaplanamadı.',
            'ZPD_CALIBRATION_ERROR',
            500,
            { cause: String(error) }
        );
    }
}
