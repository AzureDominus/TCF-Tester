import React, { useRef, useState } from 'react';
import { useStore } from '../store/useStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Play, RotateCcw, Trash2, BarChart2, Brain, List, CheckSquare, Square, ChevronDown, ChevronUp } from 'lucide-react';
import { clsx } from 'clsx';
import { DEFAULT_CSV } from '../data/defaultQuestions';

export const Dashboard: React.FC = () => {
  const { stats, questions, importQuestions, startTest, resetStats, clearAllQuestions, toggleQuestion, deleteQuestion } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showQuestionManager, setShowQuestionManager] = useState(false);
  const [showCustomStart, setShowCustomStart] = useState(false);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        importQuestions(content);
      };
      reader.readAsText(file);
    }
  };

  const handleLoadSample = () => {
    importQuestions(DEFAULT_CSV);
  };

  const accuracy = stats.totalQuestionsAnswered > 0
    ? Math.round((stats.correctAnswers / stats.totalQuestionsAnswered) * 100)
    : 0;

  const dueCount = questions.filter(q => {
    const qStats = stats.questionStats[q.id];
    return q.isEnabled && (!qStats || qStats.nextReviewAt <= Date.now());
  }).length;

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
          Master your exam with spaced repetition and interactive testing.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          label="Accuracy" 
          value={`${accuracy}%`} 
          icon={<BarChart2 className="w-6 h-6 text-primary" />} 
          delay={0.1}
        />
        <StatCard 
          label="Streak" 
          value={stats.streak.toString()} 
          icon={<Play className="w-6 h-6 text-primary" />} 
          delay={0.2}
        />
        <StatCard 
          label="Due for Review" 
          value={dueCount.toString()} 
          icon={<Brain className="w-6 h-6 text-primary" />} 
          delay={0.3}
        />
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-display font-bold">Quick Start</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ActionButton 
            onClick={() => startTest({ mode: 'all', questionCount: 20, showFeedbackImmediate: true })}
            title="Quick Review (20)"
            description="Random 20 questions with immediate feedback."
            primary
          />
          <ActionButton 
            onClick={() => startTest({ mode: 'spaced-repetition', questionCount: 0, showFeedbackImmediate: true })}
            title="Spaced Repetition"
            description={`Review ${dueCount} questions due for learning.`}
          />
          <ActionButton 
            onClick={() => startTest({ mode: 'all', questionCount: 0, showFeedbackImmediate: true })}
            title="Marathon Mode"
            description={`Test all ${questions.length} questions.`}
          />
          <ActionButton 
            onClick={() => setShowCustomStart(true)}
            title="Custom Test"
            description="Configure question count and feedback settings."
          />
        </div>
      </div>

      <div className="border-t border-white/10 pt-8 space-y-6">
        <h3 className="text-xl font-display font-bold">Data Management</h3>
        
        <div className="flex flex-wrap gap-4">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".csv"
            className="hidden"
          />
          <Button onClick={() => fileInputRef.current?.click()} icon={<Upload size={18} />}>
            Import CSV
          </Button>
          {questions.length === 0 && (
            <Button onClick={handleLoadSample} icon={<Brain size={18} />}>
              Load Sample Data
            </Button>
          )}
          <Button onClick={() => setShowQuestionManager(!showQuestionManager)} icon={<List size={18} />}>
            {showQuestionManager ? 'Hide Questions' : 'Manage Questions'}
          </Button>
          <Button onClick={resetStats} variant="outline" icon={<RotateCcw size={18} />}>
            Reset Stats
          </Button>
          <Button onClick={clearAllQuestions} variant="danger" icon={<Trash2 size={18} />}>
            Delete All Questions
          </Button>
        </div>
        
        <div className="text-sm text-muted">
          Total Questions: {questions.length}
        </div>
      </div>

      {/* Question Manager */}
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
              <h3 className="text-2xl font-display font-bold mb-6">Custom Test</h3>
              <CustomStartForm onClose={() => setShowCustomStart(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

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

const CustomStartForm = ({ onClose }: { onClose: () => void }) => {
  const { startTest, questions } = useStore();
  const [count, setCount] = useState(10);
  const [immediateFeedback, setImmediateFeedback] = useState(true);

  const handleStart = () => {
    startTest({
      mode: 'custom',
      questionCount: count,
      showFeedbackImmediate: immediateFeedback,
    });
    onClose();
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-muted mb-2">Number of Questions</label>
        <input 
          type="number" 
          min="1" 
          max={questions.length} 
          value={count} 
          onChange={(e) => setCount(parseInt(e.target.value))}
          className="w-full bg-background border border-white/10 rounded-lg p-3 text-white focus:border-primary outline-none"
        />
        <p className="text-xs text-muted mt-1">Max: {questions.length}</p>
      </div>

      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-white">Immediate Feedback</label>
        <button 
          onClick={() => setImmediateFeedback(!immediateFeedback)}
          className={clsx(
            "w-12 h-6 rounded-full transition-colors relative",
            immediateFeedback ? "bg-primary" : "bg-white/20"
          )}
        >
          <div className={clsx(
            "w-4 h-4 bg-black rounded-full absolute top-1 transition-all",
            immediateFeedback ? "left-7" : "left-1"
          )} />
        </button>
      </div>

      <div className="flex gap-4 pt-4">
        <button onClick={onClose} className="flex-1 py-3 rounded-xl font-bold border border-white/10 hover:bg-white/5">
          Cancel
        </button>
        <button onClick={handleStart} className="flex-1 py-3 rounded-xl font-bold bg-primary text-black hover:bg-primary/90">
          Start Test
        </button>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, icon, delay }: { label: string, value: string, icon: React.ReactNode, delay: number }) => (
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

const ActionButton = ({ onClick, title, description, primary }: { onClick: () => void, title: string, description: string, primary?: boolean }) => (
  <button
    onClick={onClick}
    className={clsx(
      "text-left p-8 rounded-2xl border-2 transition-all duration-300 group relative overflow-hidden",
      primary 
        ? "bg-primary text-black border-primary hover:bg-primary/90" 
        : "bg-transparent border-white/20 hover:border-white hover:bg-white/5"
    )}
  >
    <div className="relative z-10">
      <h3 className="text-2xl font-display font-bold mb-2">{title}</h3>
      <p className={clsx("text-sm", primary ? "text-black/70" : "text-muted")}>{description}</p>
    </div>
    {primary && (
      <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
    )}
  </button>
);

const Button = ({ onClick, children, variant = 'default', icon }: { onClick: () => void, children: React.ReactNode, variant?: 'default' | 'outline' | 'danger', icon?: React.ReactNode }) => {
  const variants = {
    default: "bg-white text-black hover:bg-gray-200",
    outline: "border border-white/20 hover:bg-white/10",
    danger: "border border-error/50 text-error hover:bg-error/10",
  };

  return (
    <button 
      onClick={onClick}
      className={clsx("px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors", variants[variant])}
    >
      {icon}
      {children}
    </button>
  );
};
