/**
 * Super Türkçe Stüdyosu — Aralıklı Tekrar (FSRS-7 Esinli DSR Modeli)
 * SozVarligi ve KelimeBilgisi kartlarının kalıcılık planlamasını yapar.
 */

export type FSRSRating = 1 | 2 | 3 | 4; // 1: Tekrar, 2: Zor, 3: İyi, 4: Kolay

export interface FSRSCard {
  id: string;
  term: string;
  meaning: string;
  stability: number;   // Gün cinsinden bellek kararlılığı
  difficulty: number;  // 1-10 arası zorluk
  reps: number;
  lapses: number;
  dueIso: string;
}

export function createFSRSCard(id: string, term: string, meaning: string, now = new Date()): FSRSCard {
  return {
    id,
    term,
    meaning,
    stability: 1,
    difficulty: 5,
    reps: 0,
    lapses: 0,
    dueIso: now.toISOString(),
  };
}

export function scheduleFSRSCard(card: FSRSCard, rating: FSRSRating, now = new Date()): FSRSCard {
  const nextDifficulty = Math.min(10, Math.max(1, card.difficulty + (3 - rating) * 0.6));

  let nextStability = card.stability;
  let nextLapses = card.lapses;

  if (rating === 1) {
    nextStability = Math.max(0.5, card.stability * 0.4);
    nextLapses += 1;
  } else if (rating === 2) {
    nextStability = Math.max(1, card.stability * 1.2);
  } else if (rating === 3) {
    nextStability = Math.max(1, card.stability * 2.1);
  } else {
    nextStability = Math.max(2, card.stability * 3.0);
  }

  const intervalDays = rating === 1 ? 0 : Math.max(1, Math.round(nextStability));
  const nextDue = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return {
    ...card,
    stability: Number(nextStability.toFixed(2)),
    difficulty: Number(nextDifficulty.toFixed(2)),
    reps: card.reps + 1,
    lapses: nextLapses,
    dueIso: nextDue.toISOString(),
  };
}
