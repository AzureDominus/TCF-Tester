import type { QuestionStats } from '../types';

export const calculateNextReview = (stats: QuestionStats, isCorrect: boolean): number => {
  const now = Date.now();
  const oneDay = 24 * 60 * 60 * 1000;

  if (!isCorrect) {
    return now; // Review immediately (or very soon)
  }

  // Simple exponential backoff
  const interval = Math.pow(2, stats.consecutiveCorrect) * oneDay;
  return now + interval;
};
