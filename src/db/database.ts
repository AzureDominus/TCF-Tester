import Dexie, { type EntityTable } from 'dexie';

// Database entity types
export interface DbQuestion {
  id: string;
  examType: 'oral' | 'reading';
  picture?: string;
  audio?: string;
  prompt: string;
  options: string[]; // [A, B, C, D]
  correctAnswer: string; // "A" | "B" | "C" | "D"
  isEnabled: boolean;
  contentHash: string;
  createdAt: number;
}

export interface DbQuestionStats {
  questionId: string;
  timesAnswered: number;
  timesCorrect: number;
  timesWrong: number;
  consecutiveCorrect: number;
  lastAnsweredAt: number | null;
  nextReviewAt: number;
  totalTimeMs: number;
  averageTimeMs: number;
  // SM-2 algorithm fields
  easeFactor: number; // Starts at 2.5, min 1.3
  interval: number; // Current interval in days
  repetitions: number; // Number of times reviewed successfully in a row
}

export interface DbUserStats {
  id: number; // Always 1 for single user
  totalQuestionsAnswered: number;
  correctAnswers: number;
  wrongAnswers: number;
  streak: number;
  bestStreak: number;
  totalTimeMs: number;
}

export interface DbExamResult {
  id: string;
  examType: 'oral' | 'reading';
  score: number;
  total: number;
  percentage: number;
  totalTimeMs: number;
  startedAt: number;
  completedAt: number;
  wrongQuestionIds: string[]; // Track which questions were answered incorrectly
}

// Dexie database class
class TcfTesterDatabase extends Dexie {
  questions!: EntityTable<DbQuestion, 'id'>;
  questionStats!: EntityTable<DbQuestionStats, 'questionId'>;
  userStats!: EntityTable<DbUserStats, 'id'>;
  examResults!: EntityTable<DbExamResult, 'id'>;

  constructor() {
    super('tcf-tester-db');

    // Version 1: Initial schema
    this.version(1).stores({
      questions: 'id, examType, contentHash, isEnabled, createdAt',
      questionStats: 'questionId, nextReviewAt',
      userStats: 'id',
      examResults: 'id, examType, completedAt',
    });

    // Version 2: Add SM-2 fields to questionStats
    this.version(2)
      .stores({
        questions: 'id, examType, contentHash, isEnabled, createdAt',
        questionStats: 'questionId, nextReviewAt',
        userStats: 'id',
        examResults: 'id, examType, completedAt',
      })
      .upgrade((tx) => {
        // Add default SM-2 values to existing question stats
        return tx
          .table('questionStats')
          .toCollection()
          .modify((stats) => {
            if (stats.easeFactor === undefined) {
              stats.easeFactor = 2.5;
              stats.interval = 0;
              stats.repetitions = 0;
            }
          });
      });

    // Version 3: Add wrongQuestionIds to examResults
    this.version(3)
      .stores({
        questions: 'id, examType, contentHash, isEnabled, createdAt',
        questionStats: 'questionId, nextReviewAt',
        userStats: 'id',
        examResults: 'id, examType, completedAt',
      })
      .upgrade((tx) => {
        // Add empty wrongQuestionIds array to existing exam results
        return tx
          .table('examResults')
          .toCollection()
          .modify((result) => {
            if (result.wrongQuestionIds === undefined) {
              result.wrongQuestionIds = [];
            }
          });
      });
  }
}

// Single database instance
export const db = new TcfTesterDatabase();

// Helper to get or initialize user stats
export async function getOrCreateUserStats(): Promise<DbUserStats> {
  let stats = await db.userStats.get(1);
  if (!stats) {
    stats = {
      id: 1,
      totalQuestionsAnswered: 0,
      correctAnswers: 0,
      wrongAnswers: 0,
      streak: 0,
      bestStreak: 0,
      totalTimeMs: 0,
    };
    await db.userStats.add(stats);
  }
  return stats;
}

// Helper to get or initialize question stats
export async function getOrCreateQuestionStats(
  questionId: string
): Promise<DbQuestionStats> {
  let stats = await db.questionStats.get(questionId);
  if (!stats) {
    stats = {
      questionId,
      timesAnswered: 0,
      timesCorrect: 0,
      timesWrong: 0,
      consecutiveCorrect: 0,
      lastAnsweredAt: null,
      nextReviewAt: 0,
      totalTimeMs: 0,
      averageTimeMs: 0,
      // SM-2 defaults
      easeFactor: 2.5,
      interval: 0,
      repetitions: 0,
    };
    await db.questionStats.add(stats);
  }
  return stats;
}

// Get questions due for review
export async function getQuestionsDueForReview(
  examType: 'oral' | 'reading'
): Promise<DbQuestion[]> {
  const now = Date.now();
  const allQuestions = await db.questions
    .where('examType')
    .equals(examType)
    .and((q) => q.isEnabled)
    .toArray();

  const dueQuestionIds: string[] = [];
  for (const q of allQuestions) {
    const stats = await db.questionStats.get(q.id);
    if (!stats || stats.nextReviewAt <= now) {
      dueQuestionIds.push(q.id);
    }
  }

  return allQuestions.filter((q) => dueQuestionIds.includes(q.id));
}

// Save exam result
export async function saveExamResult(
  result: Omit<DbExamResult, 'id'>
): Promise<string> {
  const id = crypto.randomUUID();
  await db.examResults.add({ ...result, id });
  return id;
}

// Get recent exam results
export async function getRecentExamResults(
  examType: 'oral' | 'reading',
  limit: number = 5
): Promise<DbExamResult[]> {
  return db.examResults
    .where('examType')
    .equals(examType)
    .reverse()
    .sortBy('completedAt')
    .then((results) => results.slice(0, limit));
}

// Get question IDs that were answered incorrectly in the last N exams
export async function getRecentMistakeQuestionIds(
  examType: 'oral' | 'reading',
  numExams: number = 3
): Promise<string[]> {
  const recentResults = await getRecentExamResults(examType, numExams);
  
  // Collect all wrong question IDs from recent exams
  const wrongIdSet = new Set<string>();
  for (const result of recentResults) {
    if (result.wrongQuestionIds) {
      result.wrongQuestionIds.forEach((id) => wrongIdSet.add(id));
    }
  }
  
  return Array.from(wrongIdSet);
}
