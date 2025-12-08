import type { DbQuestionStats } from '../db/database';

/**
 * SM-2 Spaced Repetition Algorithm (Enhanced)
 * 
 * Based on the SuperMemo 2 algorithm by Piotr Wozniak, with modifications
 * to account for response time and error history.
 * 
 * Core concepts:
 * - easeFactor (EF): How "easy" a card is. Starts at 2.5, minimum 1.3
 * - interval: Days until next review
 * - repetitions: Successful reviews in a row (reset on incorrect)
 * 
 * Quality rating (0-5 in original SM-2, we derive from answer correctness + speed):
 * - 0: Complete blackout
 * - 1: Incorrect, remembered on seeing answer
 * - 2: Incorrect, but answer felt familiar
 * - 3: Correct, but with difficulty
 * - 4: Correct, with some hesitation
 * - 5: Perfect recall
 * 
 * For TCF Tester, we map:
 * - Incorrect = quality 1
 * - Correct but slow (>2x avg time) = quality 3
 * - Correct at normal speed = quality 4
 * - Correct and fast (<0.5x avg time) = quality 5
 * - First time correct (no history) = quality 4
 */

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;

/**
 * Derive quality rating (1-5) based on correctness and response time
 */
function deriveQuality(
  isCorrect: boolean,
  timeSpentMs: number,
  averageTimeMs: number
): number {
  if (!isCorrect) {
    return 1; // Incorrect answer
  }

  // If no average yet (first answer), default to quality 4
  if (averageTimeMs === 0) {
    return 4;
  }

  const ratio = timeSpentMs / averageTimeMs;

  if (ratio < 0.5) {
    return 5; // Very fast = perfect recall
  } else if (ratio > 2.0) {
    return 3; // Slow = difficult recall
  } else {
    return 4; // Normal speed = good recall
  }
}

/**
 * Calculate new ease factor based on quality
 * Formula: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
 * where q is quality rating
 */
function calculateNewEaseFactor(currentEF: number, quality: number): number {
  const newEF = currentEF + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  return Math.max(MIN_EASE_FACTOR, newEF);
}

/**
 * Calculate new interval based on repetitions and ease factor
 * - rep 0: interval = 1 day (first learning)
 * - rep 1: interval = 6 days
 * - rep n (n >= 2): interval = previous_interval * easeFactor
 */
function calculateNewInterval(
  repetitions: number,
  easeFactor: number,
  previousInterval: number
): number {
  if (repetitions === 0) {
    return 1; // First successful review: 1 day
  } else if (repetitions === 1) {
    return 6; // Second successful review: 6 days
  } else {
    // Subsequent reviews: multiply by ease factor
    return Math.round(previousInterval * easeFactor);
  }
}

export interface SM2Result {
  nextReviewAt: number;
  easeFactor: number;
  interval: number;
  repetitions: number;
}

/**
 * Main SM-2 algorithm implementation
 * Returns updated values for nextReviewAt, easeFactor, interval, and repetitions
 */
export function calculateSM2(
  stats: DbQuestionStats,
  isCorrect: boolean,
  timeSpentMs: number = 0
): SM2Result {
  const now = Date.now();
  const quality = deriveQuality(isCorrect, timeSpentMs, stats.averageTimeMs);

  // Current values (with defaults for migration)
  const currentEF = stats.easeFactor ?? DEFAULT_EASE_FACTOR;
  const currentInterval = stats.interval ?? 0;
  const currentReps = stats.repetitions ?? 0;

  if (quality < 3) {
    // Failed: reset repetitions, keep ease factor (with penalty)
    const newEF = calculateNewEaseFactor(currentEF, quality);
    return {
      nextReviewAt: now + 10 * 60 * 1000, // Review in 10 minutes
      easeFactor: newEF,
      interval: 0,
      repetitions: 0,
    };
  } else {
    // Successful: update ease factor and calculate new interval
    const newReps = currentReps + 1;
    const newEF = calculateNewEaseFactor(currentEF, quality);
    const newInterval = calculateNewInterval(newReps, newEF, currentInterval);

    return {
      nextReviewAt: now + newInterval * ONE_DAY_MS,
      easeFactor: newEF,
      interval: newInterval,
      repetitions: newReps,
    };
  }
}

/**
 * Legacy function for backwards compatibility
 * @deprecated Use calculateSM2 instead for full SM-2 support
 */
export const calculateNextReview = (
  stats: Partial<DbQuestionStats> & { consecutiveCorrect: number },
  isCorrect: boolean
): number => {
  const now = Date.now();

  if (!isCorrect) {
    return now + 10 * 60 * 1000; // Review in 10 minutes
  }

  // Simple exponential backoff if no SM-2 fields available
  const interval = Math.pow(2, stats.consecutiveCorrect) * ONE_DAY_MS;
  return now + interval;
};

/**
 * Get a human-readable description of when a question is due
 */
export function getReviewStatus(nextReviewAt: number): string {
  const now = Date.now();
  const diff = nextReviewAt - now;

  if (diff <= 0) {
    return 'Due now';
  }

  const minutes = Math.floor(diff / (60 * 1000));
  const hours = Math.floor(diff / (60 * 60 * 1000));
  const days = Math.floor(diff / ONE_DAY_MS);

  if (days > 0) {
    return `Due in ${days} day${days > 1 ? 's' : ''}`;
  } else if (hours > 0) {
    return `Due in ${hours} hour${hours > 1 ? 's' : ''}`;
  } else {
    return `Due in ${minutes} minute${minutes > 1 ? 's' : ''}`;
  }
}
