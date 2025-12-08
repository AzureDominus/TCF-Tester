import { Link } from '@tanstack/react-router';
import { ArrowLeft, Brain, Clock, Target, Zap, BookOpen, Headphones, Shuffle, Database } from 'lucide-react';
import { Layout } from './Layout';

export const HelpPage = () => {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8 pb-12">
        <div className="flex items-center gap-4 mb-8">
          <Link
            to="/"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <h1 className="text-3xl font-display font-bold">How It Works</h1>
        </div>

        <section className="space-y-6">
          <div className="bg-secondary p-8 rounded-2xl border border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <Brain className="w-8 h-8 text-primary" />
              <h2 className="text-2xl font-bold">The Spaced Repetition Algorithm</h2>
            </div>
            <p className="text-lg text-muted leading-relaxed mb-6">
              TCF Tester uses an enhanced version of the <strong>SuperMemo 2 (SM-2)</strong> algorithm to optimize your study time. Instead of reviewing everything every day, the system calculates the perfect time for you to review each question based on your performance.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-black/20 p-6 rounded-xl border border-white/5">
                <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" />
                  Timing Matters
                </h3>
                <p className="text-sm text-muted">
                  The algorithm tracks how fast you answer. Answering correctly and quickly boosts your "Ease Factor" more than answering slowly.
                </p>
              </div>
              <div className="bg-black/20 p-6 rounded-xl border border-white/5">
                <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" />
                  Smart Intervals
                </h3>
                <p className="text-sm text-muted">
                  Questions you know well are pushed days or weeks into the future. Questions you struggle with appear more frequently until mastered.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-bold px-2">Study Modes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-secondary p-6 rounded-2xl border border-white/10">
              <div className="flex items-center gap-3 mb-3">
                <Target className="w-6 h-6 text-blue-400" />
                <h3 className="text-xl font-bold">Official Exam</h3>
              </div>
              <p className="text-muted mb-4">
                Simulates the real TCF Canada exam conditions.
              </p>
              <ul className="space-y-2 text-sm text-muted">
                <li className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                  39 questions total
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                  Timed audio (Oral)
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                  No immediate feedback
                </li>
              </ul>
            </div>

            <div className="bg-secondary p-6 rounded-2xl border border-white/10">
              <div className="flex items-center gap-3 mb-3">
                <Brain className="w-6 h-6 text-primary" />
                <h3 className="text-xl font-bold">Custom Practice</h3>
              </div>
              <p className="text-muted mb-4">
                Flexible practice sessions tailored to your needs. Choose from three modes:
              </p>
              <ul className="space-y-3 text-sm text-muted">
                <li className="flex items-start gap-2">
                  <Brain className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white">Smart Shuffle:</strong> Prioritizes questions due for review, then mixes in new ones. Best for daily study.
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <Zap className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white">Unseen Only:</strong> Only shows questions you have never answered before. Great for covering new ground.
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <Shuffle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white">Pure Random:</strong> Random selection from all available questions. Good for quick warm-ups.
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-bold px-2">Data Management</h2>
          <div className="bg-secondary p-6 rounded-2xl border border-white/10">
            <div className="flex items-center gap-3 mb-3">
              <Database className="w-6 h-6 text-green-400" />
              <h3 className="text-xl font-bold">Export & Import</h3>
            </div>
            <p className="text-muted mb-4">
              You can backup your progress or transfer it to another device using the Admin Dashboard.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="bg-black/20 p-4 rounded-lg border border-white/5">
                <strong className="text-white block mb-1">Export</strong>
                <p className="text-muted">Downloads a JSON file containing all your stats, question history, and exam results.</p>
              </div>
              <div className="bg-black/20 p-4 rounded-lg border border-white/5">
                <strong className="text-white block mb-1">Import</strong>
                <p className="text-muted">Restores your progress from a previously exported file. Warning: This overwrites current data.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-bold px-2">Question Types</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-secondary p-6 rounded-2xl border border-white/10">
              <div className="flex items-center gap-3 mb-3">
                <Headphones className="w-6 h-6 text-purple-400" />
                <h3 className="text-xl font-bold">Oral Comprehension</h3>
              </div>
              <p className="text-sm text-muted">
                Listen to audio clips and answer questions. In "Exam Mode", audio plays once and auto-advances. In practice modes, you can replay audio.
              </p>
            </div>
            <div className="bg-secondary p-6 rounded-2xl border border-white/10">
              <div className="flex items-center gap-3 mb-3">
                <BookOpen className="w-6 h-6 text-orange-400" />
                <h3 className="text-xl font-bold">Reading Comprehension</h3>
              </div>
              <p className="text-sm text-muted">
                Read texts or analyze images to answer questions. Focuses on vocabulary, grammar, and understanding context.
              </p>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
};
