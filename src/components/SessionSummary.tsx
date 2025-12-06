import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { motion } from 'framer-motion';
import { RefreshCw, Home, Eye, CheckCircle } from 'lucide-react';

export const SessionSummary: React.FC = () => {
  const { currentSession, startTest, closeSession } = useStore();
  const [showReview, setShowReview] = useState(false);

  if (!currentSession) return null;

  const total = currentSession.questions.length;
  const wrongCount = currentSession.wrongAnswers.length;
  const correctCount = total - wrongCount;
  const percentage = Math.round((correctCount / total) * 100);

  const handleRedoWrong = () => {
    startTest('review-wrong');
  };

  const handleFinish = () => {
    closeSession();
  };

  return (
    <div className="max-w-2xl mx-auto text-center space-y-8 pt-12">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="space-y-4"
      >
        <h2 className="text-4xl font-display font-bold">Session Complete</h2>
        <div className="text-8xl font-display font-bold text-primary">
          {percentage}%
        </div>
        <p className="text-muted text-xl">
          You got {correctCount} out of {total} correct.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {wrongCount > 0 && (
          <>
            <button
              onClick={handleRedoWrong}
              className="p-6 rounded-xl bg-white text-black font-bold text-lg hover:bg-gray-200 transition-colors flex flex-col items-center gap-2"
            >
              <RefreshCw size={24} />
              Redo Mistakes ({wrongCount})
            </button>
            <button
              onClick={() => setShowReview(!showReview)}
              className="p-6 rounded-xl border border-white/20 hover:bg-white/5 transition-colors flex flex-col items-center gap-2"
            >
              <Eye size={24} />
              {showReview ? 'Hide Review' : 'Review Mistakes'}
            </button>
          </>
        )}
        <button
          onClick={handleFinish}
          className={`p-6 rounded-xl border border-white/20 hover:bg-white/5 transition-colors flex flex-col items-center gap-2 ${wrongCount === 0 ? 'col-span-2' : 'col-span-2 md:col-span-2'}`}
        >
          <Home size={24} />
          Return to Dashboard
        </button>
      </div>

      {showReview && wrongCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-left space-y-4 mt-8"
        >
          <h3 className="text-xl font-bold border-b border-white/10 pb-2">Mistakes Review</h3>
          {/* We need to access the questions. 
              We can get them from store using the IDs in wrongAnswers.
          */}
          <ReviewList wrongIds={currentSession.wrongAnswers} />
        </motion.div>
      )}
    </div>
  );
};

const ReviewList = ({ wrongIds }: { wrongIds: string[] }) => {
  const { questions } = useStore();
  const wrongQuestions = questions.filter(q => wrongIds.includes(q.id));

  return (
    <div className="space-y-6">
      {wrongQuestions.map(q => (
        <div key={q.id} className="bg-secondary p-4 rounded-lg border border-white/5">
          <p className="text-sm text-primary mb-2">{q.prompt}</p>
          <div className="space-y-1">
            {q.options.map((opt, idx) => {
              const letter = ['A', 'B', 'C', 'D'][idx];
              const isCorrect = letter === q.correctAnswer;
              return (
                <div key={idx} className={`flex gap-2 ${isCorrect ? 'text-green-400 font-bold' : 'text-muted'}`}>
                  <span>{letter}.</span>
                  <span>{opt}</span>
                  {isCorrect && <CheckCircle size={16} className="mt-1" />}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
