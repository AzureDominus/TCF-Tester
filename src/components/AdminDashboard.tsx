import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from '@tanstack/react-router';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  BarChart2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Eye,
  Headphones,
  History,
  RotateCcw,
  Search,
  Target,
  TrendingUp,
  CheckCircle,
  XCircle,
  Brain,
  Filter,
  X,
  Sparkles,
  AlertTriangle,
  GraduationCap,
  Download,
  Upload,
  Settings,
} from 'lucide-react';
import { clsx } from 'clsx';
import { db, type DbQuestion, type DbQuestionStats, type DbExamResult } from '../db/database';
import type { ExamType } from '../types';
import { getReviewStatus } from '../utils/spacedRepetition';
import { useStore, resetAllStats } from '../store/useStore';

// Mastery filter types
type MasteryFilter = 'all' | 'mastered' | 'learning' | 'new' | 'struggling';

interface AdminDashboardProps {
  initialTab?: 'stats' | 'questions' | 'history' | 'settings';
  reviewTestId?: string;
}

// ============ Main Admin Dashboard ============
export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  initialTab = 'stats',
  reviewTestId,
}) => {
  const [activeTab, setActiveTab] = useState<'stats' | 'questions' | 'history' | 'settings'>(initialTab);
  const [masteryFilter, setMasteryFilter] = useState<MasteryFilter>('all');
  const [showMobileNav, setShowMobileNav] = useState(false);

  // Handle mastery card clicks
  const handleMasteryClick = useCallback((filter: MasteryFilter) => {
    setMasteryFilter(filter);
    setActiveTab('questions');
  }, []);

  // Handle tab changes with navigation
  const handleTabChange = useCallback((tab: 'stats' | 'questions' | 'history' | 'settings') => {
    setActiveTab(tab);
    setShowMobileNav(false);
    // Only reset filter when explicitly changing tabs, not when clicking mastery cards
    if (tab !== 'questions') {
      setMasteryFilter('all');
    }
  }, []);

  const handleExport = async () => {
    try {
      const userStats = await db.userStats.toArray();
      const questionStats = await db.questionStats.toArray();
      const examResults = await db.examResults.toArray();
      
      const data = {
        userStats,
        questionStats,
        examResults,
        timestamp: Date.now(),
        version: 1
      };
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tcf-progress-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export progress.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      if (!data.userStats || !data.questionStats || !data.examResults) {
        throw new Error('Invalid file format');
      }
      
      if (confirm('This will overwrite your current progress. Are you sure?')) {
        await db.transaction('rw', db.userStats, db.questionStats, db.examResults, async () => {
          await db.userStats.clear();
          await db.questionStats.clear();
          await db.examResults.clear();
          
          await db.userStats.bulkAdd(data.userStats);
          await db.questionStats.bulkAdd(data.questionStats);
          await db.examResults.bulkAdd(data.examResults);
        });
        alert('Progress imported successfully! Reloading...');
        window.location.reload();
      }
    } catch (error) {
      console.error('Import failed:', error);
      alert('Failed to import progress. Invalid file format.');
    }
    
    // Reset input
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 md:top-16 z-40 bg-background/80 backdrop-blur-lg border-b border-white/10 transition-all">
        <div className="max-w-7xl mx-auto px-4 py-3 md:py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* Title & Mobile Actions */}
            <div className="flex items-center justify-between w-full md:w-auto">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-display font-bold text-muted">Admin /</h1>
                <div className="relative md:hidden">
                  <button 
                    onClick={() => setShowMobileNav(!showMobileNav)}
                    className="flex items-center gap-2 text-xl font-display font-bold text-white"
                  >
                    <span className="capitalize">{activeTab}</span>
                    <ChevronDown className={clsx("w-5 h-5 transition-transform", showMobileNav && "rotate-180")} />
                  </button>
                  
                  <AnimatePresence>
                    {showMobileNav && (
                      <>
                        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={() => setShowMobileNav(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="absolute top-full left-0 mt-2 w-48 bg-secondary border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden"
                        >
                          {['stats', 'questions', 'history', 'settings'].map((tab) => (
                            <button
                              key={tab}
                              onClick={() => handleTabChange(tab as any)}
                              className={clsx(
                                "w-full text-left px-4 py-3 text-sm font-medium hover:bg-white/5 transition-colors flex items-center gap-3",
                                activeTab === tab ? "text-primary bg-primary/5" : "text-muted"
                              )}
                            >
                              {tab === 'stats' && <BarChart2 className="w-4 h-4" />}
                              {tab === 'questions' && <Database className="w-4 h-4" />}
                              {tab === 'history' && <History className="w-4 h-4" />}
                              {tab === 'settings' && <Settings className="w-4 h-4" />}
                              <span className="capitalize">{tab}</span>
                            </button>
                          ))}
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
                <h1 className="text-xl font-display font-bold text-white hidden md:block">Dashboard</h1>
              </div>
            </div>
            
            {/* Desktop Actions & Nav */}
            <div className="hidden md:flex items-center gap-4">
               <nav className="flex bg-white/5 p-1 rounded-lg">
                  {['stats', 'questions', 'history', 'settings'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => handleTabChange(tab as any)}
                      className={clsx(
                        "px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2",
                        activeTab === tab ? "bg-primary text-black shadow-sm" : "text-muted hover:text-white hover:bg-white/5"
                      )}
                    >
                      {tab === 'stats' && <BarChart2 className="w-4 h-4" />}
                      {tab === 'questions' && <Database className="w-4 h-4" />}
                      {tab === 'history' && <History className="w-4 h-4" />}
                      {tab === 'settings' && <Settings className="w-4 h-4" />}
                      <span className="capitalize">{tab}</span>
                    </button>
                  ))}
               </nav>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8 pb-24">
        <AnimatePresence mode="wait">
          {activeTab === 'stats' && (
            <motion.div
              key="stats"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              <StatsPanel
                onMasteryClick={handleMasteryClick}
              />
            </motion.div>
          )}
          {activeTab === 'questions' && (
            <motion.div
              key="questions"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              <QuestionsPanel
                masteryFilter={masteryFilter}
                onMasteryFilterChange={setMasteryFilter}
              />
            </motion.div>
          )}
          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              <HistoryPanel
                reviewTestId={reviewTestId}
              />
            </motion.div>
          )}
          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              <SettingsPanel
                onExport={handleExport}
                onImport={handleImport}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};



// ============ Stats Panel ============
const StatsPanel = ({
  onMasteryClick,
}: {
  onMasteryClick: (filter: MasteryFilter) => void;
}) => {
  const [examTypeFilter, setExamTypeFilter] = useState<ExamType | 'all'>('all');
  const [showExamTypeDropdown, setShowExamTypeDropdown] = useState(false);
  const userStats = useLiveQuery(() => db.userStats.get(1), []);
  const questionStats = useLiveQuery(async () => {
    const allStats = await db.questionStats.toArray();
    return allStats;
  }, []);

  const oralCount = useLiveQuery(() =>
    db.questions.where('examType').equals('oral').count()
  , []);
  const readingCount = useLiveQuery(() =>
    db.questions.where('examType').equals('reading').count()
  , []);

  const examResults = useLiveQuery(async () => {
    return db.examResults.orderBy('completedAt').reverse().toArray();
  }, []);

  // Calculate aggregate stats
  const filteredResults = examResults?.filter(
    (r) => examTypeFilter === 'all' || r.examType === examTypeFilter
  ) || [];

  const avgPercentage =
    filteredResults.length > 0
      ? Math.round(
          filteredResults.reduce((sum, r) => sum + r.percentage, 0) /
            filteredResults.length
        )
      : 0;

  const avgTimePerQuestion =
    userStats && userStats.totalQuestionsAnswered > 0
      ? Math.round(userStats.totalTimeMs / userStats.totalQuestionsAnswered / 1000)
      : 0;

  // Calculate mastery levels
  const masteredCount = questionStats?.filter((s) => s.consecutiveCorrect >= 3).length || 0;
  const learningCount = questionStats?.filter((s) => s.consecutiveCorrect > 0 && s.consecutiveCorrect < 3).length || 0;
  const newCount = questionStats?.filter((s) => s.timesAnswered === 0).length || 0;
  const strugglingCount = questionStats?.filter((s) => s.timesAnswered > 0 && s.consecutiveCorrect === 0).length || 0;

  return (
    <div className="space-y-8">
      {/* Overview Stats */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-display font-bold">Overview</h2>
          
          <div className="relative">
            <button
              onClick={() => setShowExamTypeDropdown(!showExamTypeDropdown)}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap',
                examTypeFilter === 'all'
                  ? 'bg-secondary text-white border border-white/10 hover:bg-white/5'
                  : 'bg-primary/10 text-primary border border-primary/30'
              )}
            >
              {examTypeFilter === 'all' && <Database className="w-4 h-4" />}
              {examTypeFilter === 'oral' && <Headphones className="w-4 h-4" />}
              {examTypeFilter === 'reading' && <BookOpen className="w-4 h-4" />}
              <span className="capitalize">
                {examTypeFilter === 'all' ? 'All Exams' : examTypeFilter === 'oral' ? 'Oral' : 'Reading'}
              </span>
              <ChevronDown className={clsx('w-4 h-4 transition-transform', showExamTypeDropdown && 'rotate-180')} />
            </button>

            <AnimatePresence>
              {showExamTypeDropdown && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowExamTypeDropdown(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className="absolute top-full right-0 mt-2 w-48 bg-secondary border border-white/10 rounded-xl shadow-xl overflow-hidden z-20"
                  >
                    <button
                      onClick={() => { setExamTypeFilter('all'); setShowExamTypeDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <Database className="w-4 h-4 text-muted" />
                      All Exams
                    </button>
                    <button
                      onClick={() => { setExamTypeFilter('oral'); setShowExamTypeDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <Headphones className="w-4 h-4 text-primary" />
                      Oral
                    </button>
                    <button
                      onClick={() => { setExamTypeFilter('reading'); setShowExamTypeDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <BookOpen className="w-4 h-4 text-primary" />
                      Reading
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Total Questions"
            value={(oralCount || 0) + (readingCount || 0)}
            sublabel={`Oral: ${oralCount || 0} | Reading: ${readingCount || 0}`}
            icon={<Database className="w-5 h-5 text-primary" />}
          />
          <StatCard
            label="Questions Answered"
            value={userStats?.totalQuestionsAnswered || 0}
            sublabel={`${userStats?.correctAnswers || 0} correct`}
            icon={<CheckCircle className="w-5 h-5 text-primary" />}
          />
          <StatCard
            label="Avg Score"
            value={`${avgPercentage}%`}
            sublabel={`From ${filteredResults.length} tests`}
            icon={<TrendingUp className="w-5 h-5 text-primary" />}
          />
          <StatCard
            label="Avg Time/Question"
            value={`${avgTimePerQuestion}s`}
            sublabel="Across all questions"
            icon={<Clock className="w-5 h-5 text-primary" />}
          />
        </div>
      </section>

      {/* Mastery Distribution - Clickable */}
      <section>
        <h2 className="text-xl font-display font-bold mb-4">Mastery Distribution</h2>
        <p className="text-sm text-muted mb-4">Click a card to view those questions</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <ClickableMasteryCard
            color="green"
            icon={<Target className="w-4 h-4" />}
            label="Mastered"
            count={masteredCount}
            description="3+ correct in a row"
            onClick={() => onMasteryClick('mastered')}
          />
          <ClickableMasteryCard
            color="yellow"
            icon={<Brain className="w-4 h-4" />}
            label="Learning"
            count={learningCount}
            description="1-2 correct in a row"
            onClick={() => onMasteryClick('learning')}
          />
          <ClickableMasteryCard
            color="blue"
            icon={<Database className="w-4 h-4" />}
            label="New"
            count={newCount}
            description="Never answered"
            onClick={() => onMasteryClick('new')}
          />
          <ClickableMasteryCard
            color="red"
            icon={<XCircle className="w-4 h-4" />}
            label="Struggling"
            count={strugglingCount}
            description="Answered but 0 streak"
            onClick={() => onMasteryClick('struggling')}
          />
        </div>
      </section>

      {/* Streaks */}
      <section>
        <h2 className="text-xl font-display font-bold mb-4">Streaks</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-secondary p-6 rounded-xl border border-white/10">
            <p className="text-muted text-sm mb-2">Current Streak</p>
            <p className="text-4xl font-display font-bold text-primary">
              {userStats?.streak || 0}
            </p>
          </div>
          <div className="bg-secondary p-6 rounded-xl border border-white/10">
            <p className="text-muted text-sm mb-2">Best Streak</p>
            <p className="text-4xl font-display font-bold text-primary">
              {userStats?.bestStreak || 0}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

// ============ Settings Panel ============
const SettingsPanel = ({
  onExport,
  onImport,
}: {
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) => {
  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <section>
        <h2 className="text-2xl font-display font-bold mb-6">Data Management</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-secondary p-6 rounded-xl border border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-lg bg-primary/10 text-primary">
                <Download className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Backup Data</h3>
                <p className="text-sm text-muted">Export your progress to a file</p>
              </div>
            </div>
            <button
              onClick={onExport}
              className="w-full py-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors font-medium"
            >
              Download Backup
            </button>
          </div>

          <div className="bg-secondary p-6 rounded-xl border border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-lg bg-primary/10 text-primary">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Restore Data</h3>
                <p className="text-sm text-muted">Import progress from a file</p>
              </div>
            </div>
            <label className="w-full py-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors font-medium block text-center cursor-pointer">
              Select File
              <input type="file" accept=".json" onChange={onImport} className="hidden" />
            </label>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 pt-8">
        <div className="flex items-center gap-3 mb-6">
          <AlertTriangle className="w-6 h-6 text-error" />
          <h2 className="text-2xl font-display font-bold text-error">Danger Zone</h2>
        </div>
        
        <div className="bg-error/5 border border-error/20 rounded-xl p-6">
          <h3 className="font-bold text-lg text-error mb-2">Reset All Progress</h3>
          <p className="text-muted mb-6">
            This will permanently delete all your exam history, statistics, and learning progress. 
            This action cannot be undone.
          </p>
          <button
            onClick={() => {
              if (confirm('Are you sure you want to reset all progress? This cannot be undone.')) {
                resetAllStats();
                window.location.reload();
              }
            }}
            className="flex items-center gap-2 px-6 py-3 rounded-lg bg-error text-white font-bold hover:bg-error/90 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Everything
          </button>
        </div>
      </section>
    </div>
  );
};

// ============ Clickable Mastery Card ============
const ClickableMasteryCard = ({
  color,
  icon,
  label,
  count,
  description,
  onClick,
}: {
  color: 'green' | 'yellow' | 'blue' | 'red';
  icon: React.ReactNode;
  label: string;
  count: number;
  description: string;
  onClick: () => void;
}) => {
  const colorClasses = {
    green: 'text-green-400 hover:border-green-400/50',
    yellow: 'text-yellow-400 hover:border-yellow-400/50',
    blue: 'text-blue-400 hover:border-blue-400/50',
    red: 'text-red-400 hover:border-red-400/50',
  };

  const isDisabled = count === 0;

  return (
    <button
      onClick={isDisabled ? undefined : onClick}
      disabled={isDisabled}
      className={clsx(
        'bg-secondary p-4 rounded-xl border border-white/10 text-left transition-all',
        isDisabled 
          ? 'opacity-50 cursor-not-allowed' 
          : clsx('hover:bg-white/5', colorClasses[color])
      )}
    >
      <div className={clsx('flex items-center gap-2 mb-2', isDisabled ? 'text-muted' : colorClasses[color])}>
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <p className="text-3xl font-display font-bold">{count}</p>
      <p className="text-xs text-muted">{description}</p>
    </button>
  );
};

// ============ Questions Panel with Pagination ============
const QUESTIONS_PER_PAGE = 20;

const QuestionsPanel = ({
  masteryFilter,
  onMasteryFilterChange,
}: {
  masteryFilter: MasteryFilter;
  onMasteryFilterChange: (filter: MasteryFilter) => void;
}) => {
  const [examTypeFilter, setExamTypeFilter] = useState<ExamType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showExamTypeDropdown, setShowExamTypeDropdown] = useState(false);
  const [showMasteryDropdown, setShowMasteryDropdown] = useState(false);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [examTypeFilter, searchQuery, masteryFilter]);

  // Get all questions
  const allQuestions = useLiveQuery(async () => {
    if (examTypeFilter !== 'all') {
      return db.questions.where('examType').equals(examTypeFilter).toArray();
    }
    return db.questions.toArray();
  }, [examTypeFilter]);

  // Get all question stats
  const questionStats = useLiveQuery(async () => {
    const stats = await db.questionStats.toArray();
    return new Map(stats.map((s) => [s.questionId, s]));
  }, []);

  // Filter questions
  const filteredQuestions = useMemo(() => {
    if (!allQuestions) return [];

    let filtered = allQuestions;

    // Search filter
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      filtered = filtered.filter((q) =>
        q.prompt.toLowerCase().includes(lowerQuery) ||
        q.options.some((o) => o.toLowerCase().includes(lowerQuery))
      );
    }

    // Mastery filter
    if (masteryFilter !== 'all' && questionStats) {
      filtered = filtered.filter((q) => {
        const stats = questionStats.get(q.id);
        switch (masteryFilter) {
          case 'mastered':
            return stats && stats.consecutiveCorrect >= 3;
          case 'learning':
            return stats && stats.consecutiveCorrect > 0 && stats.consecutiveCorrect < 3;
          case 'new':
            return !stats || stats.timesAnswered === 0;
          case 'struggling':
            return stats && stats.timesAnswered > 0 && stats.consecutiveCorrect === 0;
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [allQuestions, searchQuery, masteryFilter, questionStats]);

  // Pagination
  const totalPages = Math.ceil(filteredQuestions.length / QUESTIONS_PER_PAGE);
  const paginatedQuestions = filteredQuestions.slice(
    (currentPage - 1) * QUESTIONS_PER_PAGE,
    currentPage * QUESTIONS_PER_PAGE
  );

  const handlePrevPage = () => setCurrentPage((p) => Math.max(1, p - 1));
  const handleNextPage = () => setCurrentPage((p) => Math.min(totalPages, p + 1));

  return (
    <div className="space-y-6">
      {/* Filters Section */}
      <div className="space-y-4">
        {/* Search Bar */}
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search questions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-secondary border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:border-primary outline-none transition-colors focus:bg-white/5"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Exam Type Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExamTypeDropdown(!showExamTypeDropdown)}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap',
                examTypeFilter === 'all'
                  ? 'bg-secondary text-white border border-white/10 hover:bg-white/5'
                  : 'bg-primary/10 text-primary border border-primary/30'
              )}
            >
              {examTypeFilter === 'all' && <Database className="w-4 h-4" />}
              {examTypeFilter === 'oral' && <Headphones className="w-4 h-4" />}
              {examTypeFilter === 'reading' && <BookOpen className="w-4 h-4" />}
              <span className="capitalize">
                {examTypeFilter === 'all' ? 'All Exams' : examTypeFilter === 'oral' ? 'Oral' : 'Reading'}
              </span>
              <ChevronDown className={clsx('w-4 h-4 transition-transform', showExamTypeDropdown && 'rotate-180')} />
            </button>

            <AnimatePresence>
              {showExamTypeDropdown && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowExamTypeDropdown(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className="absolute top-full left-0 mt-2 w-48 bg-secondary border border-white/10 rounded-xl shadow-xl overflow-hidden z-20"
                  >
                    <button
                      onClick={() => { setExamTypeFilter('all'); setShowExamTypeDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <Database className="w-4 h-4 text-muted" />
                      All Exams
                    </button>
                    <button
                      onClick={() => { setExamTypeFilter('oral'); setShowExamTypeDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <Headphones className="w-4 h-4 text-primary" />
                      Oral
                    </button>
                    <button
                      onClick={() => { setExamTypeFilter('reading'); setShowExamTypeDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <BookOpen className="w-4 h-4 text-primary" />
                      Reading
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Mastery Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowMasteryDropdown(!showMasteryDropdown)}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap',
                masteryFilter === 'all'
                  ? 'bg-secondary text-white border border-white/10 hover:bg-white/5'
                  : 'bg-primary/10 text-primary border border-primary/30'
              )}
            >
              {masteryFilter === 'all' && <Filter className="w-4 h-4" />}
              {masteryFilter === 'mastered' && <Target className="w-4 h-4" />}
              {masteryFilter === 'learning' && <GraduationCap className="w-4 h-4" />}
              {masteryFilter === 'new' && <Sparkles className="w-4 h-4" />}
              {masteryFilter === 'struggling' && <AlertTriangle className="w-4 h-4" />}
              <span className="capitalize">{masteryFilter === 'all' ? 'All Levels' : masteryFilter}</span>
              <ChevronDown className={clsx('w-4 h-4 transition-transform', showMasteryDropdown && 'rotate-180')} />
            </button>

            <AnimatePresence>
              {showMasteryDropdown && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowMasteryDropdown(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className="absolute top-full left-0 mt-2 w-48 bg-secondary border border-white/10 rounded-xl shadow-xl overflow-hidden z-20"
                  >
                    <button
                      onClick={() => { onMasteryFilterChange('all'); setShowMasteryDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <Filter className="w-4 h-4 text-muted" />
                      All Levels
                    </button>
                    <button
                      onClick={() => { onMasteryFilterChange('mastered'); setShowMasteryDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <Target className="w-4 h-4 text-green-400" />
                      Mastered
                    </button>
                    <button
                      onClick={() => { onMasteryFilterChange('learning'); setShowMasteryDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <GraduationCap className="w-4 h-4 text-yellow-400" />
                      Learning
                    </button>
                    <button
                      onClick={() => { onMasteryFilterChange('new'); setShowMasteryDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <Sparkles className="w-4 h-4 text-blue-400" />
                      New
                    </button>
                    <button
                      onClick={() => { onMasteryFilterChange('struggling'); setShowMasteryDropdown(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                    >
                      <AlertTriangle className="w-4 h-4 text-red-400" />
                      Struggling
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Results count and pagination */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <p className="text-sm text-muted">
          Showing {paginatedQuestions.length} of {filteredQuestions.length} questions
        </p>
        
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevPage}
              disabled={currentPage === 1}
              className="p-2 rounded-lg hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Questions list */}
      <div className="space-y-2">
        {paginatedQuestions.map((q) => (
          <AdminQuestionCard
            key={q.id}
            question={q}
            stats={questionStats?.get(q.id)}
            expanded={expandedId === q.id}
            onToggle={() => setExpandedId(expandedId === q.id ? null : q.id)}
          />
        ))}
      </div>

      {/* Bottom pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-4">
          <button
            onClick={handlePrevPage}
            disabled={currentPage === 1}
            className="px-4 py-2 rounded-lg border border-white/10 hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let page: number;
              if (totalPages <= 5) {
                page = i + 1;
              } else if (currentPage <= 3) {
                page = i + 1;
              } else if (currentPage >= totalPages - 2) {
                page = totalPages - 4 + i;
              } else {
                page = currentPage - 2 + i;
              }
              return (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={clsx(
                    'w-10 h-10 rounded-lg transition-colors',
                    currentPage === page
                      ? 'bg-primary text-black font-bold'
                      : 'hover:bg-white/10'
                  )}
                >
                  {page}
                </button>
              );
            })}
          </div>
          <button
            onClick={handleNextPage}
            disabled={currentPage === totalPages}
            className="px-4 py-2 rounded-lg border border-white/10 hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}

      {filteredQuestions.length === 0 && (
        <div className="text-center py-12 text-muted">
          <Database className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No questions found</p>
          <p className="text-sm">Try adjusting your filters</p>
        </div>
      )}
    </div>
  );
};

// ============ Question Card (renamed to avoid conflict) ============
const AdminQuestionCard = ({
  question,
  stats,
  expanded,
  onToggle,
}: {
  question: DbQuestion;
  stats?: DbQuestionStats;
  expanded: boolean;
  onToggle: () => void;
}) => {
  const correctRate = stats && stats.timesAnswered > 0
    ? Math.round((stats.timesCorrect / stats.timesAnswered) * 100)
    : null;

  return (
    <div className="bg-secondary rounded-lg border border-white/10 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className={clsx(
              'p-2 rounded-lg shrink-0',
              question.examType === 'oral'
                ? 'bg-blue-500/20 text-blue-400'
                : 'bg-purple-500/20 text-purple-400'
            )}
          >
            {question.examType === 'oral' ? (
              <Headphones className="w-4 h-4" />
            ) : (
              <BookOpen className="w-4 h-4" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate mb-2">
              {question.prompt || `Reading Question (${question.id.slice(0, 8)}...)`}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="px-2 py-1 rounded bg-white/5 border border-white/10 text-muted">
                Answered: <span className="text-white font-mono">{stats?.timesAnswered || 0}</span>
              </div>
              
              {correctRate !== null && (
                <div className={clsx(
                  "px-2 py-1 rounded border font-medium",
                  correctRate >= 70 ? "bg-green-500/10 border-green-500/20 text-green-400" :
                  correctRate >= 40 ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-400" :
                  "bg-red-500/10 border-red-500/20 text-red-400"
                )}>
                  {correctRate}% Correct
                </div>
              )}
              
              {stats && stats.consecutiveCorrect > 0 && (
                <div className="px-2 py-1 rounded bg-primary/10 border border-primary/20 text-primary font-medium flex items-center gap-1">
                  <TrendingUp size={12} />
                  Streak: {stats.consecutiveCorrect}
                </div>
              )}
            </div>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-muted shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-muted shrink-0" />
        )}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-white/10"
          >
            <div className="p-4 space-y-4">
              {/* Question image */}
              {question.picture && (
                <div className="bg-background rounded-lg p-2">
                  <img
                    src={question.picture}
                    alt="Question"
                    className="max-w-full max-h-48 mx-auto rounded"
                  />
                </div>
              )}

              {/* Options */}
              <div className="grid gap-2">
                {question.options.map((opt, idx) => {
                  const letter = ['A', 'B', 'C', 'D'][idx];
                  const isCorrect = letter === question.correctAnswer;
                  return (
                    <div
                      key={idx}
                      className={clsx(
                        'p-3 rounded-lg border',
                        isCorrect
                          ? 'bg-primary/10 border-primary/30 text-primary'
                          : 'border-white/10 text-muted'
                      )}
                    >
                      <span className="font-mono font-bold mr-2">{letter}.</span>
                      {opt}
                      {isCorrect && (
                        <span className="ml-2 text-xs uppercase px-1 border border-primary/30 rounded">
                          Correct
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Stats detail */}
              {stats && (
                <div className="bg-background rounded-lg p-4 text-sm space-y-2">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-muted text-xs">Times Correct</p>
                      <p className="font-bold text-green-400">{stats.timesCorrect}</p>
                    </div>
                    <div>
                      <p className="text-muted text-xs">Times Wrong</p>
                      <p className="font-bold text-red-400">{stats.timesWrong}</p>
                    </div>
                    <div>
                      <p className="text-muted text-xs">Avg Time</p>
                      <p className="font-bold">{Math.round(stats.averageTimeMs / 1000)}s</p>
                    </div>
                    <div>
                      <p className="text-muted text-xs">Review Status</p>
                      <p className="font-bold text-primary">
                        {getReviewStatus(stats.nextReviewAt)}
                      </p>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-white/10">
                    <p className="text-xs text-muted">
                      Ease Factor: {stats.easeFactor?.toFixed(2) || 'N/A'} | 
                      Interval: {stats.interval || 0} days | 
                      Repetitions: {stats.repetitions || 0}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ============ History Panel with Review ============
const HistoryPanel = ({
  reviewTestId,
}: {
  reviewTestId?: string;
}) => {
  const [examTypeFilter, setExamTypeFilter] = useState<ExamType | 'all'>('all');
  const [selectedResultId, setSelectedResultId] = useState<string | null>(reviewTestId || null);
  const [showExamTypeDropdown, setShowExamTypeDropdown] = useState(false);

  const examResults = useLiveQuery(async () => {
    const results = await db.examResults.orderBy('completedAt').reverse().toArray();
    if (examTypeFilter !== 'all') {
      return results.filter((r) => r.examType === examTypeFilter);
    }
    return results;
  }, [examTypeFilter]);

  const selectedResult = useMemo(() => {
    if (!selectedResultId || !examResults) return null;
    return examResults.find((r) => r.id === selectedResultId);
  }, [selectedResultId, examResults]);

  if (selectedResult) {
    return (
      <TestReviewPanel
        result={selectedResult}
        onBack={() => setSelectedResultId(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="relative">
          <button
            onClick={() => setShowExamTypeDropdown(!showExamTypeDropdown)}
            className={clsx(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap',
              examTypeFilter === 'all'
                ? 'bg-secondary text-white border border-white/10 hover:bg-white/5'
                : 'bg-primary/10 text-primary border border-primary/30'
            )}
          >
            {examTypeFilter === 'all' && <Database className="w-4 h-4" />}
            {examTypeFilter === 'oral' && <Headphones className="w-4 h-4" />}
            {examTypeFilter === 'reading' && <BookOpen className="w-4 h-4" />}
            <span className="capitalize">
              {examTypeFilter === 'all' ? 'All Exams' : examTypeFilter === 'oral' ? 'Oral' : 'Reading'}
            </span>
            <ChevronDown className={clsx('w-4 h-4 transition-transform', showExamTypeDropdown && 'rotate-180')} />
          </button>

          <AnimatePresence>
            {showExamTypeDropdown && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowExamTypeDropdown(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-full left-0 mt-2 w-48 bg-secondary border border-white/10 rounded-xl shadow-xl overflow-hidden z-20"
                >
                  <button
                    onClick={() => { setExamTypeFilter('all'); setShowExamTypeDropdown(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                  >
                    <Database className="w-4 h-4 text-muted" />
                    All Exams
                  </button>
                  <button
                    onClick={() => { setExamTypeFilter('oral'); setShowExamTypeDropdown(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                  >
                    <Headphones className="w-4 h-4 text-primary" />
                    Oral
                  </button>
                  <button
                    onClick={() => { setExamTypeFilter('reading'); setShowExamTypeDropdown(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white hover:bg-white/5 text-left"
                  >
                    <BookOpen className="w-4 h-4 text-primary" />
                    Reading
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <p className="text-sm text-muted">
          Showing {examResults?.length || 0} test results
        </p>
      </div>

      {(!examResults || examResults.length === 0) ? (
        <div className="text-center py-12 text-muted">
          <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No test history yet</p>
          <p className="text-sm">Complete some tests to see your history here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {examResults.map((result) => (
            <HistoryCard
              key={result.id}
              result={result}
              onReview={() => setSelectedResultId(result.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ============ History Card ============
const HistoryCard = ({
  result,
  onReview,
}: {
  result: DbExamResult;
  onReview: () => void;
}) => {
  const date = new Date(result.completedAt);
  const duration = Math.round(result.totalTimeMs / 1000);
  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;

  return (
    <button
      onClick={onReview}
      className="w-full bg-secondary rounded-lg border border-white/10 overflow-hidden hover:bg-white/5 hover:border-white/20 transition-all text-left"
    >
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-4">
          <div
            className={clsx(
              'p-3 rounded-lg',
              result.examType === 'oral'
                ? 'bg-blue-500/20 text-blue-400'
                : 'bg-purple-500/20 text-purple-400'
            )}
          >
            {result.examType === 'oral' ? (
              <Headphones className="w-5 h-5" />
            ) : (
              <BookOpen className="w-5 h-5" />
            )}
          </div>
          <div>
            <p className="font-medium">
              {result.examType === 'oral' ? 'Oral' : 'Reading'} Exam
            </p>
            <p className="text-sm text-muted">
              {date.toLocaleDateString()} at {date.toLocaleTimeString()}
            </p>
            <p className="text-xs text-muted mt-1">
              Duration: {minutes}m {seconds}s
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className={clsx(
              'text-2xl font-display font-bold',
              result.percentage >= 80 ? 'text-green-400' :
              result.percentage >= 60 ? 'text-yellow-400' : 'text-red-400'
            )}>
              {result.percentage}%
            </p>
            <p className="text-sm text-muted">
              {result.score}/{result.total}
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/20 text-primary">
            <Eye className="w-4 h-4" />
            <span className="hidden sm:inline">Review</span>
          </div>
        </div>
      </div>
    </button>
  );
};

// ============ Test Review Panel ============
const TestReviewPanel = ({
  result,
  onBack,
}: {
  result: DbExamResult;
  onBack: () => void;
}) => {
  const { startTest } = useStore();
  const navigate = useNavigate();
  
  // Get the questions that were in this test
  const wrongQuestions = useLiveQuery(async () => {
    if (!result.wrongQuestionIds || result.wrongQuestionIds.length === 0) {
      return [];
    }
    const questions = await db.questions.bulkGet(result.wrongQuestionIds);
    return questions.filter(Boolean) as DbQuestion[];
  }, [result.wrongQuestionIds]);

  const date = new Date(result.completedAt);
  const duration = Math.round(result.totalTimeMs / 1000);
  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;

  const handleRetryWrong = async () => {
    // Store the wrong question IDs in session storage for the retry flow
    if (result.wrongQuestionIds && result.wrongQuestionIds.length > 0) {
      sessionStorage.setItem('retryQuestionIds', JSON.stringify(result.wrongQuestionIds));
      await startTest({
        mode: 'review-wrong',
        examType: result.examType,
        questionCount: 0,
        showFeedbackImmediate: true,
      });
      navigate({ to: '/' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-muted hover:text-white transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to History
      </button>

      {/* Result Summary */}
      <div className="bg-secondary rounded-2xl border border-white/10 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div
              className={clsx(
                'p-4 rounded-xl',
                result.examType === 'oral'
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'bg-purple-500/20 text-purple-400'
              )}
            >
              {result.examType === 'oral' ? (
                <Headphones className="w-8 h-8" />
              ) : (
                <BookOpen className="w-8 h-8" />
              )}
            </div>
            <div>
              <h2 className="text-2xl font-display font-bold">
                {result.examType === 'oral' ? 'Oral' : 'Reading'} Exam Review
              </h2>
              <p className="text-muted">
                {date.toLocaleDateString()} at {date.toLocaleTimeString()}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className={clsx(
              'text-4xl font-display font-bold',
              result.percentage >= 80 ? 'text-green-400' :
              result.percentage >= 60 ? 'text-yellow-400' : 'text-red-400'
            )}>
              {result.percentage}%
            </p>
            <p className="text-lg text-muted">
              {result.score}/{result.total} correct
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-background p-4 rounded-xl text-center">
            <Clock className="w-5 h-5 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold">{minutes}m {seconds}s</p>
            <p className="text-xs text-muted">Total Duration</p>
          </div>
          <div className="bg-background p-4 rounded-xl text-center">
            <CheckCircle className="w-5 h-5 text-green-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-green-400">{result.score}</p>
            <p className="text-xs text-muted">Correct</p>
          </div>
          <div className="bg-background p-4 rounded-xl text-center">
            <XCircle className="w-5 h-5 text-red-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-red-400">{result.total - result.score}</p>
            <p className="text-xs text-muted">Incorrect</p>
          </div>
        </div>

        {/* Retry button */}
        {wrongQuestions && wrongQuestions.length > 0 && (
          <button
            onClick={handleRetryWrong}
            className="w-full py-3 rounded-xl bg-primary text-black font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
            Retry {wrongQuestions.length} Wrong Questions
          </button>
        )}
      </div>

      {/* Wrong Questions */}
      {wrongQuestions && wrongQuestions.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-display font-bold text-red-400">
            Questions You Got Wrong ({wrongQuestions.length})
          </h3>
          <div className="space-y-3">
            {wrongQuestions.map((q) => (
              <div key={q.id} className="bg-secondary rounded-lg border border-red-500/30 p-4">
                {q.picture && (
                  <div className="bg-background rounded-lg p-2 mb-4">
                    <img
                      src={q.picture}
                      alt="Question"
                      className="max-w-full max-h-48 mx-auto rounded"
                    />
                  </div>
                )}
                {q.prompt && (
                  <p className="font-medium mb-4">{q.prompt}</p>
                )}
                <div className="grid gap-2">
                  {q.options.map((opt, idx) => {
                    const letter = ['A', 'B', 'C', 'D'][idx];
                    const isCorrect = letter === q.correctAnswer;
                    return (
                      <div
                        key={idx}
                        className={clsx(
                          'p-3 rounded-lg border',
                          isCorrect
                            ? 'bg-green-500/10 border-green-500/30 text-green-400'
                            : 'border-white/10 text-muted'
                        )}
                      >
                        <span className="font-mono font-bold mr-2">{letter}.</span>
                        {opt}
                        {isCorrect && (
                          <span className="ml-2 text-xs uppercase px-1 border border-green-500/30 rounded">
                            Correct Answer
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All correct message - only show if there were questions AND all were correct */}
      {result.total > 0 && result.score === result.total && (
        <div className="text-center py-12 bg-secondary rounded-2xl border border-green-500/30">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h3 className="text-2xl font-display font-bold text-green-400 mb-2">
            Perfect Score!
          </h3>
          <p className="text-muted">You got all questions correct in this exam.</p>
        </div>
      )}

      {/* No wrong questions but also no perfect score (edge case) */}
      {result.total > 0 && result.score < result.total && (!wrongQuestions || wrongQuestions.length === 0) && (
        <div className="text-center py-12 bg-secondary rounded-2xl border border-white/10">
          <History className="w-16 h-16 text-muted mx-auto mb-4" />
          <h3 className="text-xl font-display font-bold text-muted mb-2">
            No Question Details Available
          </h3>
          <p className="text-muted text-sm">Wrong question data wasn't saved for this test.</p>
        </div>
      )}
    </div>
  );
};

// ============ Stat Card ============
const StatCard = ({
  label,
  value,
  sublabel,
  icon,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
}) => (
  <div className="bg-secondary p-4 rounded-xl border border-white/10">
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <span className="text-sm font-medium text-muted">{label}</span>
    </div>
    <p className="text-2xl font-display font-bold">{value}</p>
    {sublabel && <p className="text-xs text-muted mt-1">{sublabel}</p>}
  </div>
);

export default AdminDashboard;
