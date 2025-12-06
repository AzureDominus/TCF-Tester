import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Home, RefreshCw, Eye, EyeOff, Trophy, Sparkles, Crown, Flame, Rocket, Target, Sprout } from 'lucide-react';
import { clsx } from 'clsx';
import confetti from 'canvas-confetti';

const getMotivationalContent = (percentage: number) => {
  if (percentage === 100) return { text: "PERFECT SCORE! You're unstoppable!", icon: <Crown size={32} className="text-yellow-400" /> };
  if (percentage >= 90) return { text: "Outstanding! You're crushing it!", icon: <Flame size={32} className="text-orange-500" /> };
  if (percentage >= 80) return { text: "Great job! Keep the momentum!", icon: <Rocket size={32} className="text-blue-400" /> };
  if (percentage >= 60) return { text: "Good effort! You're getting there.", icon: <Target size={32} className="text-primary" /> };
  return { text: "Keep practicing! Progress takes time.", icon: <Sprout size={32} className="text-green-400" /> };
};

export const SessionSummary: React.FC = () => {
  const { currentSession, closeSession, startTest, questions } = useStore();
  const [showReview, setShowReview] = useState(false);

  if (!currentSession) return null;

  const sessionQuestions = currentSession.questions
    .filter(id => currentSession.answers[id] !== undefined)
    .map((id: string) => questions.find(q => q.id === id))
    .filter((q): q is NonNullable<typeof q> => !!q);

  const total = sessionQuestions.length;
  
  const correctCount = sessionQuestions.filter(q => {
    const answer = currentSession.answers[q.id];
    return answer && answer.isCorrect;
  }).length;
  
  const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const wrongCount = total - correctCount;

  useEffect(() => {
    if (percentage === 100 && total > 0) {
      const duration = 3 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval: any = setInterval(function() {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        // since particles fall down, start a bit higher than random
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
      }, 250);

      return () => clearInterval(interval);
    }
  }, [percentage, total]);

  const handleRedoWrong = () => {
    startTest({
      mode: 'review-wrong',
      questionCount: 0,
      showFeedbackImmediate: currentSession.config.showFeedbackImmediate
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="text-center space-y-4"
      >
        <div className="flex items-center justify-center gap-3 mb-2">
          {percentage === 100 && <Trophy className="text-primary w-8 h-8 animate-bounce" />}
          <h2 className="text-4xl font-display font-bold">Session Complete</h2>
          {percentage === 100 && <Trophy className="text-primary w-8 h-8 animate-bounce" />}
        </div>
        
        <div className="relative inline-block">
          <div className="text-8xl font-bold text-primary font-display">
            {percentage}%
          </div>
          {percentage === 100 && (
            <motion.div 
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
              className="absolute -top-4 -right-8 text-yellow-400"
            >
              <Sparkles size={48} />
            </motion.div>
          )}
        </div>

        <div className="space-y-4">
          {(() => {
            const { text, icon } = getMotivationalContent(percentage);
            return (
              <div className="flex flex-col items-center gap-3">
                <div className="p-4 bg-white/5 rounded-full border border-white/10">
                  {icon}
                </div>
                <p className="text-2xl font-bold text-white">
                  {text}
                </p>
              </div>
            );
          })()}
          <p className="text-xl text-muted">
            You got {correctCount} out of {total} correct.
          </p>
        </div>
      </motion.div>

      <div className="flex justify-center gap-4 flex-wrap">
        <button 
          onClick={closeSession}
          className="flex items-center gap-2 px-6 py-3 bg-white text-black rounded-xl font-bold hover:bg-gray-200 transition-colors"
        >
          <Home size={20} />
          Back to Dashboard
        </button>
        {wrongCount > 0 && (
          <>
            <button 
              onClick={handleRedoWrong}
              className="flex items-center gap-2 px-6 py-3 bg-primary text-black rounded-xl font-bold hover:bg-primary/90 transition-colors"
            >
              <RefreshCw size={20} />
              Redo Mistakes ({wrongCount})
            </button>
            <button 
              onClick={() => setShowReview(!showReview)}
              className="flex items-center gap-2 px-6 py-3 bg-secondary border border-white/10 text-white rounded-xl font-bold hover:bg-white/5 transition-colors"
            >
              {showReview ? <EyeOff size={20} /> : <Eye size={20} />}
              {showReview ? 'Hide Review' : 'Review Mistakes'}
            </button>
          </>
        )}
      </div>

      <AnimatePresence>
        {showReview && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4 mt-12 overflow-hidden"
          >
            <h3 className="text-2xl font-display font-bold">Detailed Review</h3>
            {sessionQuestions.map((q, idx) => {
              const answer = currentSession.answers[q.id];
              const isCorrect = answer?.isCorrect ?? false;
              
              const selectedLetter = answer !== undefined 
                ? ['A', 'B', 'C', 'D'][answer.selectedOriginalIndex] 
                : "-";

              return (
                <motion.div 
                  key={q.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={clsx(
                    "p-6 rounded-xl border transition-colors",
                    isCorrect 
                      ? "bg-secondary border-white/5" 
                      : "bg-error/5 border-error/20"
                  )}
                >
                  <div className="flex items-start gap-4">
                    <div className="mt-1">
                      {isCorrect ? (
                        <CheckCircle className="text-primary" size={24} />
                      ) : (
                        <XCircle className="text-error" size={24} />
                      )}
                    </div>
                    <div className="flex-1 space-y-3">
                      <p className="font-medium text-lg">{q.prompt}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className={clsx(
                          "p-3 rounded-lg border",
                          isCorrect ? "bg-primary/10 border-primary/30" : "bg-error/10 border-error/30"
                        )}>
                          <span className="block text-xs uppercase opacity-70 mb-1">Your Answer</span>
                          <span className="font-bold">
                            {selectedLetter}
                            {answer !== undefined && (
                               <span className="font-normal opacity-70 ml-2">
                                 - {q.options[answer.selectedOriginalIndex]}
                               </span>
                            )}
                          </span>
                        </div>
                        
                        {!isCorrect && (
                          <div className="p-3 rounded-lg border bg-primary/10 border-primary/30">
                            <span className="block text-xs uppercase opacity-70 mb-1">Correct Answer</span>
                            <span className="font-bold">
                              {q.correctAnswer}
                              <span className="font-normal opacity-70 ml-2">
                                - {q.options[['A', 'B', 'C', 'D'].indexOf(q.correctAnswer)]}
                              </span>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
