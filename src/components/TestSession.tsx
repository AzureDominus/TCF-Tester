import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { QuestionCard } from './QuestionCard';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';

export const TestSession: React.FC = () => {
  const { questions, currentSession, answerQuestion, nextQuestion, endSession } = useStore();
  const [selectedDisplayIndex, setSelectedDisplayIndex] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  if (!currentSession || !currentSession.isActive) return null;

  const currentQuestionId = currentSession.questions[currentSession.currentIndex];
  const question = questions.find(q => q.id === currentQuestionId);
  const shuffledIndices = currentSession.shuffledOptionsMap[currentQuestionId];

  // Reset state when question changes
  useEffect(() => {
    setSelectedDisplayIndex(null);
    setShowFeedback(false);
    setIsCorrect(null);
  }, [currentQuestionId]);

  if (!question) return <div>Error: Question not found</div>;

  const handleAnswer = (displayIndex: number) => {
    if (currentSession.config.showFeedbackImmediate) {
      const correct = answerQuestion(currentQuestionId, displayIndex);
      setSelectedDisplayIndex(displayIndex);
      setIsCorrect(correct);
      setShowFeedback(true);
    } else {
      setSelectedDisplayIndex(displayIndex);
    }
  };

  const handleNext = () => {
    if (!currentSession.config.showFeedbackImmediate && selectedDisplayIndex !== null) {
      answerQuestion(currentQuestionId, selectedDisplayIndex);
    }

    if (currentSession.currentIndex < currentSession.questions.length - 1) {
      nextQuestion();
    } else {
      endSession();
    }
  };

  const progress = ((currentSession.currentIndex) / currentSession.questions.length) * 100;

  // Determine original index of correct answer for the card
  const correctAnswerLetter = question.correctAnswer; // "A", "B", "C", "D"
  const correctAnswerOriginalIndex = ['A', 'B', 'C', 'D'].indexOf(correctAnswerLetter);

  const isLastQuestion = currentSession.currentIndex === currentSession.questions.length - 1;
  const showNextButton = selectedDisplayIndex !== null;

  return (
    <div className="max-w-3xl mx-auto relative pb-20">
      {/* Header / Progress */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button onClick={endSession} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} className="text-muted" />
          </button>
          <div className="text-sm font-mono text-muted">
            {currentSession.currentIndex + 1} / {currentSession.questions.length}
          </div>
        </div>
        <div className="w-32 h-1 bg-secondary rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <QuestionCard
          key={question.id}
          question={question}
          shuffledIndices={shuffledIndices}
          onAnswer={handleAnswer}
          showFeedback={showFeedback}
          selectedDisplayIndex={selectedDisplayIndex}
          correctAnswerOriginalIndex={correctAnswerOriginalIndex}
          // If delayed feedback, we don't reveal correct answer, just selection
          revealCorrect={currentSession.config.showFeedbackImmediate && showFeedback}
        />
      </AnimatePresence>

      {/* Bottom Action Bar */}
      <AnimatePresence>
        {showNextButton && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-0 left-0 right-0 p-6 bg-secondary/80 backdrop-blur-lg border-t border-white/10"
          >
            <div className="max-w-3xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-3">
                {currentSession.config.showFeedbackImmediate && (
                  <>
                    <div className={`w-3 h-3 rounded-full ${isCorrect ? 'bg-primary' : 'bg-error'}`} />
                    <span className="font-bold font-display text-lg">
                      {isCorrect ? 'Correct!' : 'Incorrect'}
                    </span>
                  </>
                )}
                {!currentSession.config.showFeedbackImmediate && (
                  <span className="font-bold font-display text-lg text-muted">
                    Answer Recorded
                  </span>
                )}
              </div>
              <button 
                onClick={handleNext}
                className="bg-white text-black px-6 py-3 rounded-xl font-bold hover:bg-gray-200 transition-colors flex items-center gap-2"
              >
                {isLastQuestion ? 'Finish' : 'Next'}
                <ArrowRight size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
