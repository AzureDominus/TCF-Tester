import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Question, UserStats, TestSession, TestConfig } from '../types';
import { calculateNextReview } from '../utils/spacedRepetition';
import Papa from 'papaparse';

interface StoreState {
  questions: Question[];
  stats: UserStats;
  currentSession: TestSession | null;
  
  // Actions
  importQuestions: (csvContent: string) => void;
  startTest: (config: TestConfig) => void;
  answerQuestion: (questionId: string, selectedOptionIndex: number) => boolean; // returns isCorrect
  nextQuestion: () => void;
  resetStats: () => void;
  deleteQuestion: (id: string) => void;
  toggleQuestion: (id: string) => void;
  endSession: () => void;
  closeSession: () => void;
  clearAllQuestions: () => void;
}

const INITIAL_STATS: UserStats = {
  totalQuestionsAnswered: 0,
  correctAnswers: 0,
  streak: 0,
  questionStats: {},
};

const generateHash = (prompt: string, options: string[]) => {
  return prompt + options.join('');
};

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      questions: [],
      stats: INITIAL_STATS,
      currentSession: null,

      importQuestions: (csvContent) => {
        Papa.parse(csvContent, {
          header: true,
          complete: (results) => {
            const existingHashes = new Set(get().questions.map(q => q.contentHash));
            const newQuestions: Question[] = [];

            results.data.forEach((row: any) => {
              if (!row['A'] || !row['Correct Answer']) return;
              
              const prompt = row['Prompt'] || 'Choisissez la bonne réponse.';
              const options = [row['A'], row['B'], row['C'], row['D']];
              const hash = generateHash(prompt, options);

              if (!existingHashes.has(hash)) {
                newQuestions.push({
                  id: crypto.randomUUID(),
                  prompt,
                  options,
                  correctAnswer: row['Correct Answer'].trim().toUpperCase(),
                  isEnabled: true,
                  contentHash: hash,
                });
                existingHashes.add(hash);
              }
            });
            
            set((state) => ({
              questions: [...state.questions, ...newQuestions],
            }));
          },
        });
      },

      startTest: (config) => {
        const { questions, stats, currentSession } = get();
        let sessionQuestions: string[] = [];
        const availableQuestions = questions.filter(q => q.isEnabled);

        if (config.mode === 'review-wrong' && currentSession) {
          // Get IDs of questions answered incorrectly in the previous session
          sessionQuestions = Object.entries(currentSession.answers)
            .filter(([_, ans]) => !ans.isCorrect)
            .map(([qId]) => qId);
        } else if (config.mode === 'spaced-repetition') {
          const now = Date.now();
          sessionQuestions = availableQuestions
            .filter((q) => {
              const qStats = stats.questionStats[q.id];
              return !qStats || qStats.nextReviewAt <= now;
            })
            .map((q) => q.id);
            
          if (sessionQuestions.length === 0) {
             sessionQuestions = availableQuestions.map(q => q.id);
          }
        } else {
             sessionQuestions = availableQuestions.map((q) => q.id);
        }

        // Shuffle questions
        sessionQuestions = sessionQuestions.sort(() => Math.random() - 0.5);

        // Limit count if specified
        if (config.questionCount > 0 && sessionQuestions.length > config.questionCount) {
          sessionQuestions = sessionQuestions.slice(0, config.questionCount);
        }

        // Generate shuffled options map
        const shuffledOptionsMap: Record<string, number[]> = {};
        sessionQuestions.forEach((qId) => {
          shuffledOptionsMap[qId] = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
        });

        set({
          currentSession: {
            isActive: true,
            questions: sessionQuestions,
            currentIndex: 0,
            answers: {},
            shuffledOptionsMap,
            config,
          },
        });
      },

      answerQuestion: (questionId, selectedOptionIndex) => {
        const { questions, currentSession, stats } = get();
        if (!currentSession) return false;

        const question = questions.find((q) => q.id === questionId);
        if (!question) return false;

        // Map display index to original index
        const originalIndex = currentSession.shuffledOptionsMap[questionId][selectedOptionIndex];
        const selectedAnswerLetter = ['A', 'B', 'C', 'D'][originalIndex];
        const isCorrect = selectedAnswerLetter === question.correctAnswer;

        // Update Stats
        const currentQStats = stats.questionStats[questionId] || {
          timesAnswered: 0,
          timesCorrect: 0,
          lastAnsweredAt: 0,
          nextReviewAt: 0,
          consecutiveCorrect: 0,
        };

        const newQStats = {
          timesAnswered: currentQStats.timesAnswered + 1,
          timesCorrect: currentQStats.timesCorrect + (isCorrect ? 1 : 0),
          lastAnsweredAt: Date.now(),
          consecutiveCorrect: isCorrect ? currentQStats.consecutiveCorrect + 1 : 0,
          nextReviewAt: calculateNextReview(
            { ...currentQStats, consecutiveCorrect: isCorrect ? currentQStats.consecutiveCorrect + 1 : 0 },
            isCorrect
          ),
        };

        set((state) => ({
          stats: {
            ...state.stats,
            totalQuestionsAnswered: state.stats.totalQuestionsAnswered + 1,
            correctAnswers: state.stats.correctAnswers + (isCorrect ? 1 : 0),
            streak: isCorrect ? state.stats.streak + 1 : 0,
            questionStats: {
              ...state.stats.questionStats,
              [questionId]: newQStats,
            },
          },
          currentSession: {
            ...state.currentSession!,
            answers: {
              ...state.currentSession!.answers,
              [questionId]: {
                selectedOriginalIndex: originalIndex,
                isCorrect,
                timestamp: Date.now(),
              }
            }
          },
        }));

        return isCorrect;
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

      endSession: () => {
        set((state) => ({
          currentSession: state.currentSession
            ? { ...state.currentSession, isActive: false }
            : null,
        }));
      },

      closeSession: () => set({ currentSession: null }),

      resetStats: () => set({ stats: INITIAL_STATS, currentSession: null }),
      
      deleteQuestion: (id) =>
        set((state) => ({
          questions: state.questions.filter((q) => q.id !== id),
        })),

      toggleQuestion: (id) =>
        set((state) => ({
          questions: state.questions.map((q) => 
            q.id === id ? { ...q, isEnabled: !q.isEnabled } : q
          ),
        })),

      clearAllQuestions: () => set({ questions: [], currentSession: null }),
    }),
    {
      name: 'tcf-tester-storage',
      version: 2,
      migrate: (persistedState: any, version: number) => {
        if (version === 0 || version === 1) {
          // Reset session state if migrating from v1 as structure changed
          return {
            ...persistedState,
            currentSession: null,
          };
        }
        return persistedState as StoreState;
      },
    }
  )
);
