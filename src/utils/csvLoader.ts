import Papa from 'papaparse';
import type { ExamType } from '../types';
import type { DbQuestion } from '../db/database';

// CSV row types for each exam format
interface OralCsvRow {
  Picture: string;
  Audio: string;
  Prompt: string;
  A: string;
  B: string;
  C: string;
  D: string;
  Correct: string;
}

interface ReadingCsvRow {
  Picture: string;
  A: string;
  B: string;
  C: string;
  D: string;
  Answer: string;
}

// Generate content hash for deduplication
function generateContentHash(
  examType: ExamType,
  prompt: string,
  options: string[],
  picture?: string,
  audio?: string
): string {
  const content = `${examType}|${prompt}|${options.join('|')}|${picture || ''}|${audio || ''}`;
  // Simple hash function (for browser compatibility)
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

// Parse oral CSV content
export function parseOralCsv(csvContent: string): DbQuestion[] {
  const result = Papa.parse<OralCsvRow>(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  if (result.errors.length > 0) {
    console.warn('CSV parse warnings:', result.errors);
  }

  return result.data.map((row, index) => {
    const options = [row.A, row.B, row.C, row.D];
    const picture = row.Picture?.trim() || undefined;
    const audio = row.Audio?.trim() || undefined;
    const prompt = row.Prompt?.trim() || '';

    return {
      id: `oral-${index + 1}`,
      examType: 'oral' as const,
      picture,
      audio,
      prompt,
      options,
      correctAnswer: row.Correct?.trim().toUpperCase() || 'A',
      isEnabled: true,
      contentHash: generateContentHash('oral', prompt, options, picture, audio),
      createdAt: Date.now(),
    };
  });
}

// Parse reading CSV content
export function parseReadingCsv(csvContent: string): DbQuestion[] {
  const result = Papa.parse<ReadingCsvRow>(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  if (result.errors.length > 0) {
    console.warn('CSV parse warnings:', result.errors);
  }

  return result.data.map((row, index) => {
    const options = [row.A, row.B, row.C, row.D];
    const picture = row.Picture?.trim() || undefined;

    return {
      id: `reading-${index + 1}`,
      examType: 'reading' as const,
      picture,
      audio: undefined,
      prompt: '', // Reading questions have no text prompt, image contains it
      options,
      correctAnswer: row.Answer?.trim().toUpperCase() || 'A',
      isEnabled: true,
      contentHash: generateContentHash('reading', '', options, picture),
      createdAt: Date.now(),
    };
  });
}

// Load CSV from bundled path (for Vite)
export async function loadCsvFromPath(path: string): Promise<string> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Failed to load CSV: ${path}`);
  }
  return response.text();
}
