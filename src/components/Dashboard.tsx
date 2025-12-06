import React, { useRef } from 'react';
import { useStore } from '../store/useStore';
import { motion } from 'framer-motion';
import { Upload, Play, RotateCcw, Trash2, BarChart2, Brain } from 'lucide-react';
import { clsx } from 'clsx';

import { DEFAULT_CSV } from '../data/defaultQuestions';

export const Dashboard: React.FC = () => {
  const { stats, questions, importQuestions, startTest, resetStats, clearAllQuestions } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    return !qStats || qStats.nextReviewAt <= Date.now();
  }).length;

  return (
    <div className="space-y-12">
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ActionButton 
          onClick={() => startTest('all')}
          title="Start Full Test"
          description={`Test all ${questions.length} questions randomly.`}
          primary
        />
        <ActionButton 
          onClick={() => startTest('spaced-repetition')}
          title="Spaced Repetition"
          description={`Review ${dueCount} questions due for learning.`}
        />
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
