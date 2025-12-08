import { db } from './database';
import { parseOralCsv, parseReadingCsv } from '../utils/csvLoader';

// Import CSV files as raw text (Vite handles this with ?raw suffix)
import oralCsvContent from '../data/oral/TCF Canada Listen.csv?raw';
import readingCsvContent from '../data/reading/TCF Canada Reading.csv?raw';

let isSeeding = false;
let seedComplete = false;

/**
 * Seeds the database with questions from bundled CSV files.
 * Only runs if the questions table is empty.
 * Safe to call multiple times - will only seed once.
 */
export async function seedDatabase(): Promise<void> {
  // Prevent concurrent seeding
  if (isSeeding) {
    console.log('[Seed] Seeding already in progress, skipping...');
    return;
  }

  if (seedComplete) {
    console.log('[Seed] Already seeded this session, skipping...');
    return;
  }

  isSeeding = true;

  try {
    // Check if database already has questions
    const existingCount = await db.questions.count();
    if (existingCount > 0) {
      console.log(`[Seed] Database already has ${existingCount} questions, skipping seed.`);
      seedComplete = true;
      return;
    }

    console.log('[Seed] Starting database seed...');

    // Parse CSV content
    const oralQuestions = parseOralCsv(oralCsvContent);
    const readingQuestions = parseReadingCsv(readingCsvContent);

    console.log(`[Seed] Parsed ${oralQuestions.length} oral questions`);
    console.log(`[Seed] Parsed ${readingQuestions.length} reading questions`);

    // Bulk insert questions
    await db.transaction('rw', db.questions, db.questionStats, async () => {
      // Insert all questions
      await db.questions.bulkAdd([...oralQuestions, ...readingQuestions]);

      // Create initial stats for each question
      const allStats = [...oralQuestions, ...readingQuestions].map((q) => ({
        questionId: q.id,
        timesAnswered: 0,
        timesCorrect: 0,
        timesWrong: 0,
        consecutiveCorrect: 0,
        lastAnsweredAt: null,
        nextReviewAt: 0, // Due immediately (never answered)
        totalTimeMs: 0,
        averageTimeMs: 0,
        // SM-2 defaults
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
      }));

      await db.questionStats.bulkAdd(allStats);
    });

    // Initialize user stats if not present
    const userStats = await db.userStats.get(1);
    if (!userStats) {
      await db.userStats.add({
        id: 1,
        totalQuestionsAnswered: 0,
        correctAnswers: 0,
        wrongAnswers: 0,
        streak: 0,
        bestStreak: 0,
        totalTimeMs: 0,
      });
    }

    const totalCount = await db.questions.count();
    console.log(`[Seed] Database seeded successfully with ${totalCount} questions.`);
    seedComplete = true;
  } catch (error) {
    console.error('[Seed] Failed to seed database:', error);
    throw error;
  } finally {
    isSeeding = false;
  }
}

/**
 * Force re-seed the database (for development/testing).
 * Clears all existing data first.
 */
export async function forceSeedDatabase(): Promise<void> {
  console.log('[Seed] Force re-seeding database...');

  await db.transaction('rw', [db.questions, db.questionStats], async () => {
    await db.questions.clear();
    await db.questionStats.clear();
  });

  seedComplete = false;
  await seedDatabase();
}

/**
 * Get seed status for debugging
 */
export function getSeedStatus(): { isSeeding: boolean; seedComplete: boolean } {
  return { isSeeding, seedComplete };
}
