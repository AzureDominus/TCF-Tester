import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useStore, useQuestion } from '../store/useStore';
import { QuestionCard } from './QuestionCard';
import { AudioPlayer } from './AudioPlayer';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, X, Headphones, BookOpen, Clock } from 'lucide-react';
import { clsx } from 'clsx';

export const TestSession: React.FC = () => {
  const { currentSession, answerQuestion, nextQuestion, endSession } = useStore();
  const [selectedDisplayIndex, setSelectedDisplayIndex] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);
  const [audioEnded, setAudioEnded] = useState(false);
  const [audioTimedOut, setAudioTimedOut] = useState(false);
  const [hasAudioPlayed, setHasAudioPlayed] = useState(false);

  // Timer for tracking time spent on question
  const questionStartTime = useRef<number>(Date.now());
  const [timeSpent, setTimeSpent] = useState(0);

  const currentQuestionId = currentSession?.questions[currentSession.currentIndex];
  const question = useQuestion(currentQuestionId);
  const shuffledIndices = currentSession?.shuffledOptionsMap[currentQuestionId || ''];

  // Check if timed audio is enabled
  const isTimedAudio = Boolean(currentSession?.config.timedAudio && question?.audio);

  // Reset state when question changes
  useEffect(() => {
    setSelectedDisplayIndex(null);
    setShowFeedback(false);
    setIsCorrect(null);
    setIsAnswering(false);
    setAudioEnded(false);
    setAudioTimedOut(false);
    setHasAudioPlayed(false);
    questionStartTime.current = Date.now();
    setTimeSpent(0);
  }, [currentQuestionId]);

  // Update timer every second
  useEffect(() => {
    if (!currentSession?.isActive || showFeedback) return;

    const interval = setInterval(() => {
      setTimeSpent(Date.now() - questionStartTime.current);
    }, 1000);

    return () => clearInterval(interval);
  }, [currentSession?.isActive, showFeedback, currentQuestionId]);

  // Handle audio started - mark that audio has played
  const handleAudioStarted = useCallback(() => {
    setHasAudioPlayed(true);
  }, []);

  // Handle timed audio - auto-advance when audio ends
  const handleAudioEnded = useCallback(async () => {
    setAudioEnded(true);
    
    // In timed mode, always auto-advance when audio ends
    if (isTimedAudio && !audioTimedOut) {
      setAudioTimedOut(true);
      
      const timeSpentMs = Date.now() - questionStartTime.current;
      
      // If no answer was selected, mark as wrong with -1
      // If answer was selected but not submitted, submit it now
      if (selectedDisplayIndex === null) {
        await answerQuestion(currentQuestionId!, -1, timeSpentMs);
      } else if (!currentSession?.answers[currentQuestionId!]) {
        // Answer selected but not yet submitted (delayed feedback mode)
        await answerQuestion(currentQuestionId!, selectedDisplayIndex, timeSpentMs);
      }
      
      // Auto-advance to next question after a brief delay
      setTimeout(async () => {
        if (currentSession && currentSession.currentIndex < currentSession.questions.length - 1) {
          nextQuestion();
        } else if (currentSession) {
          await endSession();
        }
      }, 500);
    }
  }, [isTimedAudio, selectedDisplayIndex, audioTimedOut, currentQuestionId, currentSession, answerQuestion, nextQuestion, endSession]);

  if (!currentSession || !currentSession.isActive) return null;

  if (!question || !shuffledIndices) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const handleAnswer = async (displayIndex: number) => {
    if (isAnswering) return;
    setIsAnswering(true);

    const timeSpentMs = Date.now() - questionStartTime.current;

    if (currentSession.config.showFeedbackImmediate) {
      const correct = await answerQuestion(currentQuestionId!, displayIndex, timeSpentMs);
      setSelectedDisplayIndex(displayIndex);
      setIsCorrect(correct);
      setShowFeedback(true);
    } else {
      setSelectedDisplayIndex(displayIndex);
    }
    setIsAnswering(false);
  };

  const handleNext = async () => {
    if (!currentSession.config.showFeedbackImmediate && selectedDisplayIndex !== null) {
      const timeSpentMs = Date.now() - questionStartTime.current;
      await answerQuestion(currentQuestionId!, selectedDisplayIndex, timeSpentMs);
    }

    if (currentSession.currentIndex < currentSession.questions.length - 1) {
      nextQuestion();
    } else {
      await endSession();
    }
  };

  const progress =
    ((currentSession.currentIndex + 1) / currentSession.questions.length) * 100;

  // Determine original index of correct answer for the card
  const correctAnswerLetter = question.correctAnswer; // "A", "B", "C", "D"
  const correctAnswerOriginalIndex = ['A', 'B', 'C', 'D'].indexOf(
    correctAnswerLetter
  );

  const isLastQuestion =
    currentSession.currentIndex === currentSession.questions.length - 1;
  const showNextButton = selectedDisplayIndex !== null;

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-3xl mx-auto relative pb-32">
      {/* Header / Progress */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => endSession()}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={20} className="text-muted" />
          </button>
          <div className="flex items-center gap-2">
            {currentSession.examType === 'oral' ? (
              <Headphones size={16} className="text-blue-400" />
            ) : (
              <BookOpen size={16} className="text-purple-400" />
            )}
            <span className="text-sm font-mono text-muted">
              {currentSession.currentIndex + 1} / {currentSession.questions.length}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-mono text-muted">{formatTime(timeSpent)}</span>
          <div className="w-32 h-1 bg-secondary rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Question Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={question.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="space-y-6"
        >
          {/* Image (if present) */}
          {question.picture && (
            <div className="rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black p-4">
              <img
                src={question.picture}
                alt="Question"
                className="w-full h-auto max-h-[400px] object-contain drop-shadow-2xl"
                loading="eager"
              />
            </div>
          )}

          {/* Audio Player (for oral exams) */}
          {question.audio && (
            <div className="relative">
              <AudioPlayer
                src={question.audio}
                autoPlay={isTimedAudio}
                timedMode={isTimedAudio}
                hasPlayed={hasAudioPlayed}
                onPlay={handleAudioStarted}
                onEnded={handleAudioEnded}
                className="mb-4"
              />
              {isTimedAudio && !audioEnded && (
                <div className="flex items-center gap-2 text-amber-400 text-sm mt-2">
                  <Clock size={14} />
                  <span>Answer before audio ends!</span>
                </div>
              )}
              {audioTimedOut && (
                <div className="flex items-center gap-2 text-error text-sm mt-2">
                  <X size={14} />
                  <span>Time's up! Moving to next question...</span>
                </div>
              )}
            </div>
          )}

          {/* Prompt (for oral exams with text prompt) */}
          {question.prompt && currentSession.examType === 'oral' && (
            <div className="bg-secondary rounded-xl p-4 border border-white/10">
              <p className="text-lg text-white">{question.prompt}</p>
            </div>
          )}

          {/* Answer Options */}
          <QuestionCard
            question={question}
            shuffledIndices={shuffledIndices}
            onAnswer={handleAnswer}
            showFeedback={showFeedback}
            selectedDisplayIndex={selectedDisplayIndex}
            correctAnswerOriginalIndex={correctAnswerOriginalIndex}
            revealCorrect={
              currentSession.config.showFeedbackImmediate && showFeedback
            }
          />
        </motion.div>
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
                    <div
                      className={clsx(
                        'w-3 h-3 rounded-full',
                        isCorrect ? 'bg-primary' : 'bg-error'
                      )}
                    />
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
