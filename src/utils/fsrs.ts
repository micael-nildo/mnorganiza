import type { Flashcard, MistakeLog } from '../types/platform';

export type FsrsRating = 1 | 2 | 3 | 4; // 1=Errei, 2=Difícil, 3=Bom, 4=Fácil

export interface FsrsResult {
  stability: number;
  difficulty: number;
  intervalDays: number;
  nextReviewAt: string;
  retrievability: number;
}

/**
 * Pure FSRS v4.5 inspired spaced-repetition scheduler.
 * Stability S (in days), Difficulty D (1..10), Target Retention R (0.80..0.95).
 */
export function computeFsrsReview(
  card: Pick<Flashcard, 'fsrsStability' | 'fsrsDifficulty' | 'reps' | 'lapses'>,
  rating: FsrsRating,
  targetRetention = 0.9,
  todayIso = '2026-12-15',
): FsrsResult {
  const clampedR = Math.min(0.95, Math.max(0.8, targetRetention));
  let s = Math.max(0.2, card.fsrsStability);
  let d = Math.min(10, Math.max(1, card.fsrsDifficulty));

  // Initial review when reps === 0
  if (card.reps === 0) {
    const initS: Record<FsrsRating, number> = { 1: 0.4, 2: 1.2, 3: 3.1, 4: 7.5 };
    const initD: Record<FsrsRating, number> = { 1: 7.2, 2: 5.8, 3: 4.9, 4: 3.6 };
    s = initS[rating];
    d = initD[rating];
  } else {
    // Update difficulty (mean reversion toward 5.0)
    const deltaD = -0.75 * (rating - 3);
    d = Math.min(10, Math.max(1, d + deltaD * 0.8 + (5.0 - d) * 0.08));

    if (rating === 1) {
      // Lapse: stability shrinks significantly
      s = Math.max(0.3, s * 0.28);
    } else {
      const hardPenalty = rating === 2 ? 0.65 : 1.0;
      const easyBonus = rating === 4 ? 1.45 : 1.0;
      const growth =
        1 +
        Math.exp(0.95) *
          (11 - d) *
          Math.pow(s, -0.15) *
          hardPenalty *
          easyBonus *
          0.18;
      s = Math.min(3650, s * Math.max(1.15, growth));
    }
  }

  // Optimal interval from FSRS forgetting curve: I = S * 9 * (1/R - 1)
  const rawInterval = rating === 1 ? 1 : Math.max(1, Math.round(s * 9 * (1 / clampedR - 1)));
  const intervalDays = Math.min(365, rawInterval);

  const baseDate = new Date(`${todayIso}T00:00:00Z`);
  const nextDate = new Date(baseDate.getTime() + intervalDays * 86_400_000);
  const nextReviewAt = nextDate.toISOString().slice(0, 10);

  // Predicted retrievability right at next interval
  const retrievability = Math.round(Math.pow(1 + intervalDays / (9 * s), -1) * 1000) / 1000;

  return {
    stability: Math.round(s * 100) / 100,
    difficulty: Math.round(d * 100) / 100,
    intervalDays,
    nextReviewAt,
    retrievability,
  };
}

export function formatClozeFront(text: string): string {
  return text.replace(/\{\{c\d+::([^}]+)\}\}/g, '[ ... ]');
}

export function formatClozeBack(text: string): string {
  return text.replace(/\{\{c\d+::([^}]+)\}\}/g, '$1');
}

export function buildFlashcardFromMistake(mistake: MistakeLog, todayIso = '2026-12-15'): Flashcard {
  const hasLatex = mistake.resolutionLatex.includes('$') || mistake.resolutionLatex.includes('\\');
  return {
    id: `fc-err-${mistake.id}-${Date.now()}`,
    deckName: `${mistake.origin} · ${mistake.subject}`,
    cardType: hasLatex ? 'latex' : 'basic',
    frontText: `[${mistake.topic}] ${mistake.questionText}\n(Causa anterior: ${mistake.rootCause})`,
    backText: `Gabarito: ${mistake.correctAnswer}\nResolução: ${mistake.resolutionLatex}\nRegra Corretiva: ${mistake.correctionRule}`,
    fsrsStability: 0.5,
    fsrsDifficulty: 6.0,
    reps: 0,
    lapses: 1,
    nextReviewAt: todayIso,
    lastReviewAt: '',
    isTemplateSeed: false,
  };
}

export function forecastFsrsWorkload(cards: Flashcard[], todayIso = '2026-12-15', days = 14): Array<{
  date: string;
  label: string;
  dueCount: number;
}> {
  const base = new Date(`${todayIso}T00:00:00Z`).getTime();
  const out: Array<{ date: string; label: string; dueCount: number }> = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(base + i * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    const label = `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
    const dueCount = cards.filter((c) => (i === 0 ? c.nextReviewAt <= iso : c.nextReviewAt === iso)).length;
    out.push({ date: iso, label, dueCount });
  }
  return out;
}
