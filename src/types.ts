export interface Question {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string; // "A" | "B" | "C" | "D"
  isEnabled: boolean;
  contentHash: string; // For deduplication
}

export interface QuestionStats {
  timesAnswered: number;
  timesCorrect: number;
  lastAnsweredAt: number;
  nextReviewAt: number;
  consecutiveCorrect: number;
}

export interface UserStats {
  totalQuestionsAnswered: number;
  correctAnswers: number;
  streak: number;
  questionStats: Record<string, QuestionStats>;
}

export interface TestConfig {
  mode: 'all' | 'wrong' | 'spaced-repetition' | 'review-wrong' | 'custom';
  questionCount: number; // 0 = all available
  showFeedbackImmediate: boolean;
}

export interface TestSession {
  isActive: boolean;
  questions: string[]; // IDs
  currentIndex: number;
  // Record of questionId -> details
  answers: Record<string, {
    selectedOriginalIndex: number;
    isCorrect: boolean;
    timestamp: number;
  }>;
  shuffledOptionsMap: Record<string, number[]>; // questionId -> shuffled indices
  config: TestConfig;
}
