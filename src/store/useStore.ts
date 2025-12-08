import { create } from 'zustand';
import { useLiveQuery } from 'dexie-react-hooks';
import type { TestSession, TestConfig, ExamType } from '../types';
import { calculateSM2 } from '../utils/spacedRepetition';
import {
  db,
  getOrCreateQuestionStats,
  getOrCreateUserStats,
  saveExamResult,
  getRecentExamResults,
  getRecentMistakeQuestionIds,
} from '../db/database';

// UI-only state managed by Zustand (ephemeral, not persisted)
interface UIState {
  currentSession: TestSession | null;
  isLoading: boolean;
  isDbReady: boolean;
  error: string | null;

  // Actions
  setDbReady: (ready: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  startTest: (config: TestConfig) => Promise<void>;
  answerQuestion: (
    questionId: string,
    selectedOptionIndex: number,
    timeSpentMs: number
  ) => Promise<boolean>;
  nextQuestion: () => void;
  endSession: () => Promise<void>;
  closeSession: () => void;
}

export const useStore = create<UIState>((set, get) => ({
  currentSession: null,
  isLoading: false,
  isDbReady: false,
  error: null,

  setDbReady: (ready) => set({ isDbReady: ready }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),

  startTest: async (config) => {
    set({ isLoading: true, error: null });

    try {
      const { currentSession } = get();
      let sessionQuestionIds: string[] = [];

      // Get available questions based on exam type
      const availableQuestions = await db.questions
        .where('examType')
        .equals(config.examType)
        .and((q) => q.isEnabled)
        .toArray();

      if (config.mode === 'review-wrong' && currentSession) {
        // Get IDs of questions answered incorrectly in the previous session
        sessionQuestionIds = Object.entries(currentSession.answers)
          .filter(([_, ans]) => !ans.isCorrect)
          .map(([qId]) => qId);
      } else if (config.mode === 'recent-mistakes') {
        // Get questions that were wrong in the last 3 exams
        const recentMistakeIds = await getRecentMistakeQuestionIds(config.examType, 3);
        
        // Filter to only include enabled questions
        const enabledIds = new Set(availableQuestions.map((q) => q.id));
        sessionQuestionIds = recentMistakeIds.filter((id) => enabledIds.has(id));
        
        // If no recent mistakes, fall back to all questions
        if (sessionQuestionIds.length === 0) {
          sessionQuestionIds = availableQuestions.map((q) => q.id);
        }
      } else if (config.mode === 'spaced-repetition') {
        const now = Date.now();

        // Get questions due for review
        const dueQuestions: string[] = [];
        const notDueQuestions: string[] = [];
        
        for (const q of availableQuestions) {
          const stats = await db.questionStats.get(q.id);
          if (!stats || stats.nextReviewAt <= now) {
            dueQuestions.push(q.id);
          } else {
            notDueQuestions.push(q.id);
          }
        }

        if (config.questionCount > 0) {
          // If we have a specific count, prioritize due questions then fill with others
          sessionQuestionIds = [...dueQuestions];
          
          // If we need more questions to meet the count
          if (sessionQuestionIds.length < config.questionCount) {
            const shuffledNotDue = notDueQuestions.sort(() => Math.random() - 0.5);
            sessionQuestionIds.push(...shuffledNotDue);
          }
        } else {
          // If no count specified (e.g. "Due" button), just show due questions
          // Fallback to all if none are due
          sessionQuestionIds =
            dueQuestions.length > 0
              ? dueQuestions
              : availableQuestions.map((q) => q.id);
        }
      } else if (config.mode === 'unseen') {
        // Get questions that have never been answered
        const unseenQuestions: string[] = [];
        
        for (const q of availableQuestions) {
          const stats = await db.questionStats.get(q.id);
          if (!stats || stats.timesAnswered === 0) {
            unseenQuestions.push(q.id);
          }
        }
        
        sessionQuestionIds = unseenQuestions;
      } else if (config.mode === 'random') {
        // Pure random mode - just shuffle all available questions
        sessionQuestionIds = availableQuestions.map((q) => q.id);
      } else {
        sessionQuestionIds = availableQuestions.map((q) => q.id);
      }

      // Shuffle questions
      sessionQuestionIds = sessionQuestionIds.sort(() => Math.random() - 0.5);

      // Limit count if specified (39 for official exams)
      if (
        config.questionCount > 0 &&
        sessionQuestionIds.length > config.questionCount
      ) {
        sessionQuestionIds = sessionQuestionIds.slice(0, config.questionCount);
      }

      // Generate shuffled options map for each question
      // Skip shuffling if options are just single letters (A, B, C, D)
      const shuffledOptionsMap: Record<string, number[]> = {};
      const questionMap = new Map(availableQuestions.map((q) => [q.id, q]));
      
      for (const qId of sessionQuestionIds) {
        const question = questionMap.get(qId);
        const shouldSkipShuffle = question?.options?.every(
          (opt) => /^[A-Da-d]\.?$/.test(opt.trim())
        );
        
        if (shouldSkipShuffle) {
          // Keep original order [0, 1, 2, 3]
          shuffledOptionsMap[qId] = [0, 1, 2, 3];
        } else {
          shuffledOptionsMap[qId] = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
        }
      }

      set({
        currentSession: {
          id: crypto.randomUUID(),
          isActive: true,
          examType: config.examType,
          questions: sessionQuestionIds,
          currentIndex: 0,
          answers: {},
          shuffledOptionsMap,
          config,
          startedAt: Date.now(),
        },
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to start test:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to start test',
        isLoading: false,
      });
    }
  },

  answerQuestion: async (questionId, selectedOptionIndex, timeSpentMs) => {
    const { currentSession } = get();
    if (!currentSession) return false;

    try {
      const question = await db.questions.get(questionId);
      if (!question) return false;

      // Handle timed-out questions (selectedOptionIndex === -1)
      const isTimedOut = selectedOptionIndex === -1;
      let originalIndex: number;
      let isCorrect: boolean;

      if (isTimedOut) {
        // Timed out - mark as wrong with no valid selection
        originalIndex = -1;
        isCorrect = false;
      } else {
        // Map display index to original index
        originalIndex =
          currentSession.shuffledOptionsMap[questionId][selectedOptionIndex];
        const selectedAnswerLetter = ['A', 'B', 'C', 'D'][originalIndex];
        isCorrect = selectedAnswerLetter === question.correctAnswer;
      }

      // Update question stats in Dexie
      const currentQStats = await getOrCreateQuestionStats(questionId);
      const newConsecutiveCorrect = isCorrect
        ? currentQStats.consecutiveCorrect + 1
        : 0;
      const newTotalTime = currentQStats.totalTimeMs + timeSpentMs;
      const newTimesAnswered = currentQStats.timesAnswered + 1;

      // Calculate SM-2 spaced repetition values
      const sm2Result = calculateSM2(currentQStats, isCorrect, timeSpentMs);

      await db.questionStats.update(questionId, {
        timesAnswered: newTimesAnswered,
        timesCorrect: currentQStats.timesCorrect + (isCorrect ? 1 : 0),
        timesWrong: currentQStats.timesWrong + (isCorrect ? 0 : 1),
        lastAnsweredAt: Date.now(),
        consecutiveCorrect: newConsecutiveCorrect,
        nextReviewAt: sm2Result.nextReviewAt,
        easeFactor: sm2Result.easeFactor,
        interval: sm2Result.interval,
        repetitions: sm2Result.repetitions,
        totalTimeMs: newTotalTime,
        averageTimeMs: Math.round(newTotalTime / newTimesAnswered),
      });

      // Update global user stats in Dexie
      const userStats = await getOrCreateUserStats();
      await db.userStats.update(1, {
        totalQuestionsAnswered: userStats.totalQuestionsAnswered + 1,
        correctAnswers: userStats.correctAnswers + (isCorrect ? 1 : 0),
        wrongAnswers: userStats.wrongAnswers + (isCorrect ? 0 : 1),
        streak: isCorrect ? userStats.streak + 1 : 0,
        bestStreak: isCorrect
          ? Math.max(userStats.bestStreak, userStats.streak + 1)
          : userStats.bestStreak,
        totalTimeMs: userStats.totalTimeMs + timeSpentMs,
      });

      // Update session state in Zustand
      set((state) => ({
        currentSession: state.currentSession
          ? {
              ...state.currentSession,
              answers: {
                ...state.currentSession.answers,
                [questionId]: {
                  selectedOriginalIndex: originalIndex,
                  isCorrect,
                  timestamp: Date.now(),
                  timeSpentMs,
                },
              },
            }
          : null,
      }));

      return isCorrect;
    } catch (error) {
      console.error('Failed to answer question:', error);
      return false;
    }
  },

  nextQuestion: () => {
    set((state) => {
      if (!state.currentSession) return {};
      return {
        currentSession: {
          ...state.currentSession,
          currentIndex: state.currentSession.currentIndex + 1,
        },
      };
    });
  },

  endSession: async () => {
    const { currentSession } = get();
    if (!currentSession) return;

    const completedAt = Date.now();
    const answers = Object.values(currentSession.answers);
    const score = answers.filter((a) => a.isCorrect).length;
    const total = answers.length;
    const totalTimeMs = answers.reduce((sum, a) => sum + a.timeSpentMs, 0);

    // Don't save anything if no questions were answered
    if (total === 0) {
      set({ currentSession: null });
      return;
    }

    // Only save exam result for "first attempt" modes (not repeat flows)
    // review-wrong is a repeat flow - stats already updated per question but don't save as a separate exam result
    const isRepeatFlow = currentSession.config.mode === 'review-wrong';
    
    if (!isRepeatFlow) {
      // Get IDs of incorrectly answered questions
      const wrongQuestionIds = Object.entries(currentSession.answers)
        .filter(([_, a]) => !a.isCorrect)
        .map(([qId]) => qId);

      // Save exam result to Dexie
      await saveExamResult({
        examType: currentSession.examType,
        score,
        total,
        percentage: total > 0 ? Math.round((score / total) * 100) : 0,
        totalTimeMs,
        startedAt: currentSession.startedAt,
        completedAt,
        wrongQuestionIds,
      });
    }

    set((state) => ({
      currentSession: state.currentSession
        ? { ...state.currentSession, isActive: false, completedAt }
        : null,
    }));
  },

  closeSession: () => set({ currentSession: null }),
}));

// ============ Dexie React Hooks for reactive data ============

/**
 * Get all questions for an exam type (reactive)
 */
export function useQuestions(examType?: ExamType) {
  return useLiveQuery(async () => {
    if (examType) {
      return db.questions.where('examType').equals(examType).toArray();
    }
    return db.questions.toArray();
  }, [examType]);
}

/**
 * Get a single question by ID (reactive)
 */
export function useQuestion(questionId: string | undefined) {
  return useLiveQuery(async () => {
    if (!questionId) return undefined;
    return db.questions.get(questionId);
  }, [questionId]);
}

/**
 * Get question count by exam type (reactive)
 */
export function useQuestionCounts() {
  return useLiveQuery(async () => {
    const oral = await db.questions
      .where('examType')
      .equals('oral')
      .and((q) => q.isEnabled)
      .count();
    const reading = await db.questions
      .where('examType')
      .equals('reading')
      .and((q) => q.isEnabled)
      .count();
    return { oral, reading, total: oral + reading };
  }, []);
}

/**
 * Get questions due for review by exam type (reactive)
 */
export function useDueForReviewCounts() {
  return useLiveQuery(async () => {
    const now = Date.now();

    const oralQuestions = await db.questions
      .where('examType')
      .equals('oral')
      .and((q) => q.isEnabled)
      .toArray();

    const readingQuestions = await db.questions
      .where('examType')
      .equals('reading')
      .and((q) => q.isEnabled)
      .toArray();

    let oralDue = 0;
    let readingDue = 0;

    for (const q of oralQuestions) {
      const stats = await db.questionStats.get(q.id);
      if (!stats || stats.nextReviewAt <= now) {
        oralDue++;
      }
    }

    for (const q of readingQuestions) {
      const stats = await db.questionStats.get(q.id);
      if (!stats || stats.nextReviewAt <= now) {
        readingDue++;
      }
    }

    return { oral: oralDue, reading: readingDue, total: oralDue + readingDue };
  }, []);
}

/**
 * Get user stats (reactive)
 */
export function useUserStats() {
  return useLiveQuery(() => db.userStats.get(1), []);
}

/**
 * Get recent exam results (reactive)
 */
export function useRecentExamResults(examType: ExamType, limit: number = 5) {
  return useLiveQuery(
    () => getRecentExamResults(examType, limit),
    [examType, limit]
  );
}

/**
 * Get count of questions wrong in last N exams per exam type (reactive)
 */
export function useRecentMistakeCounts(numExams: number = 3) {
  return useLiveQuery(async () => {
    const oralMistakes = await getRecentMistakeQuestionIds('oral', numExams);
    const readingMistakes = await getRecentMistakeQuestionIds('reading', numExams);
    
    return {
      oral: oralMistakes.length,
      reading: readingMistakes.length,
      total: oralMistakes.length + readingMistakes.length,
    };
  }, [numExams]);
}

/**
 * Get question stats by ID (reactive)
 */
export function useQuestionStats(questionId: string | undefined) {
  return useLiveQuery(async () => {
    if (!questionId) return undefined;
    return db.questionStats.get(questionId);
  }, [questionId]);
}

// ============ Database utility functions ============

/**
 * Reset all user stats and progress (for debugging/testing)
 */
export async function resetAllStats(): Promise<void> {
  await db.transaction(
    'rw',
    [db.questionStats, db.userStats, db.examResults],
    async () => {
      // Reset all question stats
      const allStats = await db.questionStats.toArray();
      for (const stats of allStats) {
        await db.questionStats.update(stats.questionId, {
          timesAnswered: 0,
          timesCorrect: 0,
          timesWrong: 0,
          consecutiveCorrect: 0,
          lastAnsweredAt: null,
          nextReviewAt: 0,
          totalTimeMs: 0,
          averageTimeMs: 0,
        });
      }

      // Reset user stats
      await db.userStats.update(1, {
        totalQuestionsAnswered: 0,
        correctAnswers: 0,
        wrongAnswers: 0,
        streak: 0,
        bestStreak: 0,
        totalTimeMs: 0,
      });

      // Clear exam results
      await db.examResults.clear();
    }
  );
}
