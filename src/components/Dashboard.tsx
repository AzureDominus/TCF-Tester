import React, { useState } from 'react';
import {
  useStore,
  useQuestionCounts,
  useDueForReviewCounts,
  useUserStats,
  useRecentMistakeCounts,
  resetAllStats,
} from '../store/useStore';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  RotateCcw,
  BarChart2,
  Brain,
  Headphones,
  BookOpen,
  Zap,
  Target,
  Shuffle,
  AlertCircle,
  Settings,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { clsx } from 'clsx';
import { Link } from '@tanstack/react-router';
import type { ExamType } from '../types';

export const Dashboard: React.FC = () => {
  const { startTest, isLoading, isDbReady } = useStore();
  const questionCounts = useQuestionCounts();
  const dueCounts = useDueForReviewCounts();
  const userStats = useUserStats();
  const recentMistakeCounts = useRecentMistakeCounts(3);
  const [showCustomStart, setShowCustomStart] = useState(false);
  const [selectedExamType, setSelectedExamType] = useState<ExamType>('oral');

  const accuracy =
    userStats && userStats.totalQuestionsAnswered > 0
      ? Math.round(
          (userStats.correctAnswers / userStats.totalQuestionsAnswered) * 100
        )
      : 0;

  const handleStartExam = (examType: ExamType) => {
    startTest({
      mode: 'exam',
      examType,
      questionCount: 39,
      showFeedbackImmediate: false, // Exam mode: feedback at end
      timedAudio: examType === 'oral', // Auto-advance when audio ends for oral exams
    });
  };

  const handleStartPractice = (examType: ExamType, mode: 'all' | 'spaced-repetition' | 'random' | 'recent-mistakes', countOverride?: number) => {
    const count = countOverride ?? (mode === 'all' || mode === 'random' ? 20 : 0);
    startTest({
      mode,
      examType,
      questionCount: count,
      showFeedbackImmediate: true,
      timedAudio: examType === 'oral', // Enable timed audio for all oral modes
    });
  };

  if (!isDbReady) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted">Loading question bank...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-20">
      <header className="space-y-4">
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-6xl font-display font-bold tracking-tighter text-white"
        >
          TCF<span className="text-primary">.TESTER</span>
        </motion.h1>
        <p className="text-muted text-xl max-w-md">
          Master your TCF Canada exam with spaced repetition and interactive
          testing.
        </p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        <StatCard
          label="Accuracy"
          value={`${accuracy}%`}
          icon={<BarChart2 className="w-6 h-6 text-primary" />}
          delay={0.1}
        />
        <StatCard
          label="Best Streak"
          value={userStats?.bestStreak?.toString() || '0'}
          icon={<Zap className="w-6 h-6 text-primary" />}
          delay={0.15}
        />
        <StatCard
          label="Current Streak"
          value={userStats?.streak?.toString() || '0'}
          icon={<Play className="w-6 h-6 text-primary" />}
          delay={0.2}
        />
        <StatCard
          label="Due for Review"
          value={dueCounts?.total?.toString() || '0'}
          icon={<Brain className="w-6 h-6 text-primary" />}
          delay={0.25}
        />
      </div>

      {/* Exam Type Selector Cards */}
      <div className="space-y-6">
        <h3 className="text-xl font-display font-bold">Choose Your Exam</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ExamTypeCard
            examType="oral"
            title="Compréhension Orale"
            description="Listening comprehension exam"
            icon={<Headphones className="w-8 h-8" />}
            questionCount={questionCounts?.oral || 0}
            dueCount={dueCounts?.oral || 0}
            onStartExam={() => handleStartExam('oral')}
            onStartPractice={(mode) => handleStartPractice('oral', mode)}
            isLoading={isLoading}
          />
          <ExamTypeCard
            examType="reading"
            title="Compréhension Écrite"
            description="Reading comprehension exam"
            icon={<BookOpen className="w-8 h-8" />}
            questionCount={questionCounts?.reading || 0}
            dueCount={dueCounts?.reading || 0}
            onStartExam={() => handleStartExam('reading')}
            onStartPractice={(mode) => handleStartPractice('reading', mode)}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Recent Mistakes Practice - Promoted Section */}
      {(recentMistakeCounts?.oral || 0) + (recentMistakeCounts?.reading || 0) > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-error" />
            <h3 className="text-xl font-display font-bold text-error">Needs Attention</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(recentMistakeCounts?.oral || 0) > 0 && (
              <button
                onClick={() => handleStartPractice('oral', 'recent-mistakes')}
                className="flex items-center gap-4 p-6 rounded-2xl border border-error/30 bg-error/5 hover:bg-error/10 hover:border-error/50 transition-all text-left group"
              >
                <div className="p-3 rounded-full bg-error/10 text-error group-hover:scale-110 transition-transform">
                  <Headphones size={24} />
                </div>
                <div>
                  <p className="font-bold text-lg text-white group-hover:text-error transition-colors">Review Oral Mistakes</p>
                  <p className="text-sm text-muted">{recentMistakeCounts?.oral} questions from last 3 tests</p>
                </div>
                <ArrowRight className="ml-auto w-5 h-5 text-error opacity-0 group-hover:opacity-100 transition-all transform translate-x-[-10px] group-hover:translate-x-0" />
              </button>
            )}
            {(recentMistakeCounts?.reading || 0) > 0 && (
              <button
                onClick={() => handleStartPractice('reading', 'recent-mistakes')}
                className="flex items-center gap-4 p-6 rounded-2xl border border-error/30 bg-error/5 hover:bg-error/10 hover:border-error/50 transition-all text-left group"
              >
                <div className="p-3 rounded-full bg-error/10 text-error group-hover:scale-110 transition-transform">
                  <BookOpen size={24} />
                </div>
                <div>
                  <p className="font-bold text-lg text-white group-hover:text-error transition-colors">Review Reading Mistakes</p>
                  <p className="text-sm text-muted">{recentMistakeCounts?.reading} questions from last 3 tests</p>
                </div>
                <ArrowRight className="ml-auto w-5 h-5 text-error opacity-0 group-hover:opacity-100 transition-all transform translate-x-[-10px] group-hover:translate-x-0" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="space-y-6">
        <h3 className="text-xl font-display font-bold">Quick Practice</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ActionButton
            onClick={() => {
              setSelectedExamType('oral');
              setShowCustomStart(true);
            }}
            title="Custom Practice"
            description="Configure your perfect study session."
            icon={<Target className="w-5 h-5" />}
            primary
          />
        </div>
      </div>

      <div className="border-t border-white/10 pt-8 space-y-6">
        <h3 className="text-xl font-display font-bold">Settings</h3>

        <div className="flex flex-wrap gap-4">
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/20 text-white hover:border-primary hover:text-primary transition-all"
          >
            <Settings size={18} />
            Admin Dashboard
          </Link>
          <Link
            to="/help"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/20 text-white hover:border-primary hover:text-primary transition-all"
          >
            <HelpCircle size={18} />
            How It Works
          </Link>
          <Button
            onClick={() => resetAllStats()}
            variant="danger"
            icon={<RotateCcw size={18} />}
          >
            Reset All Progress
          </Button>
        </div>

        <div className="text-sm text-muted space-y-1">
          <p>
            Total Questions: {questionCounts?.total || 0} (Oral:{' '}
            {questionCounts?.oral || 0}, Reading: {questionCounts?.reading || 0}
            )
          </p>
          <p>
            Total Answered: {userStats?.totalQuestionsAnswered || 0} | Correct:{' '}
            {userStats?.correctAnswers || 0} | Wrong:{' '}
            {userStats?.wrongAnswers || 0}
          </p>
        </div>
      </div>

      {/* COMMENTED OUT: Question Manager - moved to admin dashboard
      <AnimatePresence>
        {showQuestionManager && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-secondary rounded-xl border border-white/10 p-6 mt-6">
              <h3 className="text-xl font-bold mb-4">Question Bank</h3>
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                {questions.map((q) => (
                  <QuestionManagerItem 
                    key={q.id} 
                    q={q} 
                    toggleQuestion={toggleQuestion} 
                    deleteQuestion={deleteQuestion} 
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      */}

      {/* Custom Start Modal */}
      <AnimatePresence>
        {showCustomStart && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-secondary w-full max-w-md p-8 rounded-2xl border border-white/10"
            >
              <h3 className="text-2xl font-display font-bold mb-6">
                Custom {selectedExamType === 'oral' ? 'Oral' : 'Reading'} Test
              </h3>
              <CustomStartForm
                initialExamType={selectedExamType}
                maxQuestionsOral={questionCounts?.oral || 0}
                maxQuestionsReading={questionCounts?.reading || 0}
                onClose={() => setShowCustomStart(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      
    </div>
  );
};

/* COMMENTED OUT: Question Manager Item - moved to admin dashboard
const QuestionManagerItem = ({ q, toggleQuestion, deleteQuestion }: { q: any, toggleQuestion: (id: string) => void, deleteQuestion: (id: string) => void }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-background rounded-lg border border-white/5 hover:border-white/20 transition-colors overflow-hidden">
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center gap-4 flex-1">
          <button onClick={() => toggleQuestion(q.id)} className="text-primary hover:text-white shrink-0">
            {q.isEnabled ? <CheckSquare size={20} /> : <Square size={20} className="text-muted" />}
          </button>
          <div 
            className={clsx("flex-1 cursor-pointer", !q.isEnabled && "opacity-50")}
            onClick={() => setExpanded(!expanded)}
          >
            <p className="font-medium text-sm">{q.prompt}</p>
            {!expanded && <p className="text-xs text-muted truncate">Click to view details</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
           <button onClick={() => setExpanded(!expanded)} className="text-muted hover:text-white p-2">
             {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
           </button>
           <button onClick={() => deleteQuestion(q.id)} className="text-error hover:bg-error/10 p-2 rounded">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-3 pb-3 border-t border-white/5"
          >
             <div className="pt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                {q.options.map((opt: string, idx: number) => {
                   const letter = ['A', 'B', 'C', 'D'][idx];
                   const isCorrect = letter === q.correctAnswer;
                   return (
                     <div key={idx} className={clsx(
                       "p-2 rounded border",
                       isCorrect ? "bg-primary/10 border-primary/30 text-primary" : "border-white/5 text-muted"
                     )}>
                       <span className="font-mono font-bold mr-2">{letter}.</span>
                       {opt}
                       {isCorrect && <span className="ml-2 text-xs uppercase border border-primary/30 px-1 rounded">Correct</span>}
                     </div>
                   );
                })}
             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
*/

interface ExamTypeCardProps {
  examType: ExamType;
  title: string;
  description: string;
  icon: React.ReactNode;
  questionCount: number;
  dueCount: number;
  onStartExam: () => void;
  onStartPractice: (mode: 'all' | 'spaced-repetition', count?: number) => void;
  isLoading: boolean;
}

const ExamTypeCard: React.FC<ExamTypeCardProps> = ({
  title,
  description,
  icon,
  questionCount,
  dueCount,
  onStartExam,
  onStartPractice,
  isLoading,
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-transparent p-8 rounded-2xl border-2 border-white/20 hover:border-primary/50 transition-all duration-300 group relative overflow-hidden"
  >
    {/* Subtle glow effect on hover */}
    <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    
    <div className="relative z-10">
      <div className="flex items-start justify-between mb-6">
        <div className="p-3 rounded-xl bg-primary/10 text-primary group-hover:bg-primary/20 transition-colors">
          {icon}
        </div>
        <div className="text-right">
          <p className="text-muted font-mono text-sm uppercase">Questions</p>
          <p className="text-2xl font-display font-bold">{questionCount}</p>
        </div>
      </div>

      <h3 className="text-2xl font-display font-bold mb-1">{title}</h3>
      <p className="text-muted text-sm mb-2">{description}</p>
      {dueCount > 0 && (
        <p className="text-primary text-sm font-medium mb-6">
          <Brain className="inline w-4 h-4 mr-1" />
          {dueCount} due for review
        </p>
      )}
      {dueCount === 0 && <div className="mb-6" />}

      <div className="space-y-3">
        <button
          onClick={onStartExam}
          disabled={isLoading || questionCount < 39}
          className={clsx(
            'w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2',
            'bg-primary text-black hover:bg-primary/90',
            (isLoading || questionCount < 39) && 'opacity-50 cursor-not-allowed'
          )}
        >
          <Target size={18} />
          Start Exam (39 Questions)
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => onStartPractice('spaced-repetition', 20)}
            disabled={isLoading || questionCount === 0}
            className="py-2 rounded-lg font-medium bg-white/10 hover:bg-white/20 transition-colors text-sm disabled:opacity-50"
          >
            Quick 20
          </button>
          <button
            onClick={() => onStartPractice('spaced-repetition')}
            disabled={isLoading || dueCount === 0}
            className="py-2 rounded-lg font-medium border border-primary/30 text-primary hover:bg-primary/10 transition-colors text-sm disabled:opacity-50"
          >
            Due ({dueCount})
          </button>
        </div>
      </div>
    </div>
  </motion.div>
);
const CustomStartForm = ({
  initialExamType,
  maxQuestionsOral,
  maxQuestionsReading,
  onClose,
}: {
  initialExamType: ExamType;
  maxQuestionsOral: number;
  maxQuestionsReading: number;
  onClose: () => void;
}) => {
  const { startTest } = useStore();
  const [examType, setExamType] = useState<ExamType>(initialExamType);
  const [mode, setMode] = useState<'spaced-repetition' | 'random' | 'unseen'>('spaced-repetition');
  const [count, setCount] = useState<number | string>(20);
  const [immediateFeedback, setImmediateFeedback] = useState(true);
  const [timedAudio, setTimedAudio] = useState(true);

  const maxQuestions = examType === 'oral' ? maxQuestionsOral : maxQuestionsReading;

  const handleStart = () => {
    const finalCount = typeof count === 'string' ? parseInt(count) || 1 : count;
    startTest({
      mode,
      examType,
      questionCount: Math.min(Math.max(1, finalCount), maxQuestions),
      showFeedbackImmediate: immediateFeedback,
      timedAudio: examType === 'oral' ? timedAudio : undefined,
    });
    onClose();
  };

  return (
    <div className="space-y-6">
      {/* Exam Type Selector */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-black/20 rounded-xl border border-white/5">
        <button
          onClick={() => setExamType('oral')}
          className={clsx(
            'py-2 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2',
            examType === 'oral'
              ? 'bg-primary text-black shadow-lg'
              : 'text-muted hover:text-white'
          )}
        >
          <Headphones size={16} />
          Oral
        </button>
        <button
          onClick={() => setExamType('reading')}
          className={clsx(
            'py-2 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2',
            examType === 'reading'
              ? 'bg-primary text-black shadow-lg'
              : 'text-muted hover:text-white'
          )}
        >
          <BookOpen size={16} />
          Reading
        </button>
      </div>

      {/* Mode Selector */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-muted">Practice Mode</label>
        <div className="grid grid-cols-1 gap-3">
          <button
            onClick={() => setMode('spaced-repetition')}
            className={clsx(
              'p-4 rounded-xl border text-left transition-all relative overflow-hidden group',
              mode === 'spaced-repetition'
                ? 'border-primary bg-primary/10'
                : 'border-white/10 bg-white/5 hover:border-white/30'
            )}
          >
            <div className="flex items-center gap-3 mb-1">
              <Brain className={clsx("w-5 h-5", mode === 'spaced-repetition' ? "text-primary" : "text-muted")} />
              <span className={clsx("font-bold", mode === 'spaced-repetition' ? "text-white" : "text-white/80")}>Smart Shuffle</span>
            </div>
            <p className="text-xs text-muted pl-8">Prioritizes questions due for review, then mixes in new ones.</p>
          </button>

          <button
            onClick={() => setMode('unseen')}
            className={clsx(
              'p-4 rounded-xl border text-left transition-all relative overflow-hidden group',
              mode === 'unseen'
                ? 'border-primary bg-primary/10'
                : 'border-white/10 bg-white/5 hover:border-white/30'
            )}
          >
            <div className="flex items-center gap-3 mb-1">
              <Zap className={clsx("w-5 h-5", mode === 'unseen' ? "text-primary" : "text-muted")} />
              <span className={clsx("font-bold", mode === 'unseen' ? "text-white" : "text-white/80")}>Unseen Only</span>
            </div>
            <p className="text-xs text-muted pl-8">Only shows questions you have never answered before.</p>
          </button>

          <button
            onClick={() => setMode('random')}
            className={clsx(
              'p-4 rounded-xl border text-left transition-all relative overflow-hidden group',
              mode === 'random'
                ? 'border-primary bg-primary/10'
                : 'border-white/10 bg-white/5 hover:border-white/30'
            )}
          >
            <div className="flex items-center gap-3 mb-1">
              <Shuffle className={clsx("w-5 h-5", mode === 'random' ? "text-primary" : "text-muted")} />
              <span className={clsx("font-bold", mode === 'random' ? "text-white" : "text-white/80")}>Pure Random</span>
            </div>
            <p className="text-xs text-muted pl-8">Random selection from all available questions.</p>
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-muted mb-2">
          Number of Questions
        </label>
        <input
          type="number"
          inputMode="numeric"
          min="1"
          max={maxQuestions}
          value={count}
          onChange={(e) => {
            const val = e.target.value;
            if (val === '') {
              setCount('');
            } else {
              setCount(parseInt(val));
            }
          }}
          className="w-full bg-background border border-white/10 rounded-lg p-3 text-white focus:border-primary outline-none"
        />
        <p className="text-xs text-muted mt-1">Max: {maxQuestions}</p>
      </div>

      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-white">
          Immediate Feedback
        </label>
        <button
          onClick={() => setImmediateFeedback(!immediateFeedback)}
          className={clsx(
            'w-12 h-6 rounded-full transition-colors relative',
            immediateFeedback ? 'bg-primary' : 'bg-white/20'
          )}
        >
          <div
            className={clsx(
              'w-4 h-4 bg-black rounded-full absolute top-1 transition-all',
              immediateFeedback ? 'left-7' : 'left-1'
            )}
          />
        </button>
      </div>

      {/* Timed Audio toggle - only for oral exams */}
      {examType === 'oral' && (
        <div className="flex items-center justify-between">
          <div>
            <label className="text-sm font-medium text-white block">
              Timed Audio
            </label>
            <p className="text-xs text-muted">Auto-advance when audio ends</p>
          </div>
          <button
            onClick={() => setTimedAudio(!timedAudio)}
            className={clsx(
              'w-12 h-6 rounded-full transition-colors relative',
              timedAudio ? 'bg-primary' : 'bg-white/20'
            )}
          >
            <div
              className={clsx(
                'w-4 h-4 bg-black rounded-full absolute top-1 transition-all',
                timedAudio ? 'left-7' : 'left-1'
              )}
            />
          </button>
        </div>
      )}

      <div className="flex gap-4 pt-4">
        <button
          onClick={onClose}
          className="flex-1 py-3 rounded-xl font-bold border border-white/10 hover:bg-white/5"
        >
          Cancel
        </button>
        <button
          onClick={handleStart}
          className="flex-1 py-3 rounded-xl font-bold bg-primary text-black hover:bg-primary/90"
        >
          Start Test
        </button>
      </div>
    </div>
  );
};

const StatCard = ({
  label,
  value,
  icon,
  delay,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  delay: number;
}) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay }}
    className="bg-secondary p-6 rounded-2xl border border-white/5 hover:border-primary/50 transition-colors"
  >
    <div className="flex justify-between items-start mb-4">
      <span className="text-muted font-mono text-sm uppercase">{label}</span>
      {icon}
    </div>
    <div className="text-4xl font-display font-bold">{value}</div>
  </motion.div>
);

const ActionButton = ({
  onClick,
  title,
  description,
  primary,
  icon,
}: {
  onClick: () => void;
  title: string;
  description: string;
  primary?: boolean;
  icon?: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    className={clsx(
      'text-left p-8 rounded-2xl border-2 transition-all duration-300 group relative overflow-hidden',
      primary
        ? 'bg-primary text-black border-primary hover:bg-primary/90'
        : 'bg-transparent border-white/20 hover:border-white hover:bg-white/5'
    )}
  >
    <div className="relative z-10">
      <div className="flex items-center gap-3 mb-2">
        {icon && (
          <span className={primary ? 'text-black' : 'text-primary'}>{icon}</span>
        )}
        <h3 className="text-2xl font-display font-bold">{title}</h3>
      </div>
      <p className={clsx('text-sm', primary ? 'text-black/70' : 'text-muted')}>
        {description}
      </p>
    </div>
    {primary && (
      <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
    )}
  </button>
);

const Button = ({
  onClick,
  children,
  variant = 'default',
  icon,
}: {
  onClick: () => void;
  children: React.ReactNode;
  variant?: 'default' | 'outline' | 'danger';
  icon?: React.ReactNode;
}) => {
  const variants = {
    default: 'bg-white text-black hover:bg-gray-200',
    outline: 'border border-white/20 hover:bg-white/10',
    danger: 'border border-error/50 text-error hover:bg-error/10',
  };

  return (
    <button
      onClick={onClick}
      className={clsx(
        'px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors',
        variants[variant]
      )}
    >
      {icon}
      {children}
    </button>
  );
};
