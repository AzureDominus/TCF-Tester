import React from 'react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import type { Question } from '../types';

interface QuestionCardProps {
  question: Question;
  shuffledIndices: number[];
  onAnswer: (displayIndex: number) => void;
  showFeedback: boolean;
  selectedDisplayIndex: number | null;
  correctAnswerOriginalIndex: number; // 0=A, 1=B, 2=C, 3=D
  revealCorrect?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  shuffledIndices,
  onAnswer,
  showFeedback,
  selectedDisplayIndex,
  correctAnswerOriginalIndex,
  revealCorrect = true,
}) => {
  const correctDisplayIndex = shuffledIndices.indexOf(correctAnswerOriginalIndex);

  return (
    <div className="w-full max-w-2xl mx-auto mt-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8"
      >
        <h2 className="text-sm font-mono text-primary mb-2 uppercase tracking-wider">
          {question.prompt}
        </h2>
      </motion.div>

      <div className="space-y-3">
        {shuffledIndices.map((originalIndex, displayIndex) => {
          const optionText = question.options[originalIndex];
          const isSelected = selectedDisplayIndex === displayIndex;
          const isCorrect = displayIndex === correctDisplayIndex;
          
          let stateStyles = "border-muted hover:border-white hover:bg-white/5";
          if (showFeedback) {
            if (revealCorrect && isCorrect) {
              stateStyles = "border-primary bg-primary/10 text-primary";
            } else if (revealCorrect && isSelected && !isCorrect) {
              stateStyles = "border-error bg-error/10 text-error";
            } else if (isSelected) {
               // Selected but not revealing correct yet (or delayed feedback mode)
               stateStyles = "border-blue-500 bg-blue-500/20 text-blue-400";
            } else {
              stateStyles = "border-muted opacity-50";
            }
          } else if (isSelected) {
            stateStyles = "border-blue-500 bg-blue-500/20 text-blue-400";
          }

          return (
            <motion.button
              key={`${question.id}-${originalIndex}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: displayIndex * 0.1, duration: 0.3 }}
              onClick={() => !showFeedback && onAnswer(displayIndex)}
              disabled={showFeedback}
              className={clsx(
                "w-full text-left p-6 rounded-xl border-2 transition-all duration-200 font-medium text-lg relative overflow-hidden group",
                stateStyles
              )}
            >
              <span className="relative z-10 flex items-start gap-4">
                <span className="font-mono text-sm opacity-50 mt-1">
                  {['A', 'B', 'C', 'D'][displayIndex]}
                </span>
                <span>{optionText}</span>
              </span>
              
              {/* Hover effect for non-feedback state */}
              {!showFeedback && (
                <div className="absolute inset-0 bg-white/5 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-300" />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
