export type ExamType = 'oral' | 'reading';

export interface Question {
  id: string;
  examType: ExamType;
  picture?: string; // URL to image (always present for reading, optional for oral)
  audio?: string; // URL to audio file (oral only)
  prompt: string; // Text prompt (oral only, empty for reading)
  options: string[]; // [A, B, C, D]
  correctAnswer: string; // "A" | "B" | "C" | "D"
  isEnabled: boolean;
  contentHash: string; // For deduplication
}

export interface QuestionStats {
  questionId: string;
  timesAnswered: number;
  timesCorrect: number;
  timesWrong: number;
  consecutiveCorrect: number;
  lastAnsweredAt: number | null;
  nextReviewAt: number;
  totalTimeMs: number;
  averageTimeMs: number;
}

export interface UserStats {
  totalQuestionsAnswered: number;
  correctAnswers: number;
  wrongAnswers: number;
  streak: number;
  bestStreak: number;
  totalTimeMs: number;
}

export interface ExamResult {
  id: string;
  examType: ExamType;
  score: number;
  total: number;
  percentage: number;
  totalTimeMs: number;
  startedAt: number;
  completedAt: number;
}

export interface TestConfig {
  mode: 'all' | 'wrong' | 'spaced-repetition' | 'review-wrong' | 'custom' | 'exam' | 'random' | 'recent-mistakes' | 'unseen';
  examType: ExamType;
  questionCount: number; // 0 = all available, 39 for official exams
  showFeedbackImmediate: boolean;
  timedAudio?: boolean; // For oral exams: auto-advance when audio ends without answer
}

export interface TestSession {
  id: string;
  isActive: boolean;
  examType: ExamType;
  questions: string[]; // IDs
  currentIndex: number;
  // Record of questionId -> details
  answers: Record<string, {
    selectedOriginalIndex: number;
    isCorrect: boolean;
    timestamp: number;
    timeSpentMs: number;
  }>;
  shuffledOptionsMap: Record<string, number[]>; // questionId -> shuffled indices
  config: TestConfig;
  startedAt: number;
  completedAt?: number;
}
