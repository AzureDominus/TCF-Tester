# TCF Tester - AI Agent Instructions

## Project Overview
TCF Tester is a professional study app for TCF Canada exam preparation, featuring separate oral (listening) and reading test modes, spaced repetition with SM-2 algorithm, and admin analytics. Built with React, TypeScript, Vite, Tailwind CSS v3, TanStack Router, and Dexie (IndexedDB). The app features a "Midnight Terminal" aesthetic (dark background `#0a0a0a` with neon green accents `#ccff00`).

## Architecture & Data Flow

### State Management (Zustand + Dexie)
- **Hybrid approach**: Ephemeral UI state in Zustand, persistent data in IndexedDB via Dexie
- **Zustand state** (`src/store/useStore.ts`): Only manages `currentSession`, loading states, and UI actions
- **Dexie database** (`src/db/database.ts`): Stores questions, stats, exam results with versioned schema migrations
- **Critical pattern**: Use `useLiveQuery` from `dexie-react-hooks` to reactively query database in components
- **Database structure**:
  - `questions`: Question content, exam type, audio/image URLs, contentHash for deduplication
  - `questionStats`: Per-question performance tracking with SM-2 algorithm fields (easeFactor, interval, repetitions)
  - `userStats`: Global stats (accuracy, streak, total time)
  - `examResults`: Historical test results with wrong question tracking

### Routing (TanStack Router)
- **Main routes**: `/` (Dashboard), `/test` (TestSession), `/test/summary` (SessionSummary), `/admin` (AdminDashboard)
- **Page transitions**: Framer Motion with `AnimatePresence` for smooth page-to-page animations
- **Navigation pattern**: Use `<Link>` from TanStack Router, `useNavigate()` for programmatic navigation
- **Router file**: `src/router.tsx` defines all routes and transitions

### Question Types & Exam Modes
- **Two exam types**: `oral` (listening with audio) and `reading` (text/image comprehension)
- **Oral questions**: Have `audio` URL, optional `picture`, text `prompt`, and 4 options
- **Reading questions**: Have `picture` URL (required), empty `prompt`, and 4 options
- **Test modes**:
  - `exam`: Official 39-question timed exam with delayed feedback
  - `all`: Practice with random selection (default 20 questions)
  - `random`: Pure random selection (shuffled each time)
  - `spaced-repetition`: Questions due for review based on SM-2 algorithm
  - `recent-mistakes`: Questions wrong in last 3 exams
  - `review-wrong`: Re-test mistakes from previous session

### Question Answer Tracking
- **Critical distinction**: `currentSession.answers` is a `Record<questionId, {selectedOriginalIndex, isCorrect, timestamp, timeSpentMs}>`, NOT an array
- **Shuffled options**: Each question has a `shuffledOptionsMap` that maps display indices to original indices (A=0, B=1, C=2, D=3)
- **Answer flow**:
  1. User clicks option → store `displayIndex`
  2. If immediate feedback: call `answerQuestion(questionId, displayIndex, timeSpentMs)` → maps to original index → updates stats
  3. If delayed feedback: store locally, only commit on "Next" button
  4. Time tracking: `questionStartTime` ref tracks time spent per question

### Spaced Repetition Logic (SM-2 Algorithm)
- **Enhanced SM-2**: Uses SuperMemo 2 algorithm with time-based quality adjustments
- **Key fields**: `easeFactor` (2.5 default, 1.3 min), `interval` (days), `repetitions` (consecutive correct)
- **Quality mapping**:
  - Incorrect = quality 1 (resets interval)
  - Correct but slow (>2x avg) = quality 3
  - Correct at normal speed = quality 4
  - Correct and fast (<0.5x avg) = quality 5
- **File**: `src/utils/spacedRepetition.ts` with `calculateSM2()` function
- **Dashboard integration**: "Due for Review" counts questions where `nextReviewAt <= now`

### Timed Audio Mode (Oral Exams)
- **Auto-advance**: When `timedAudio: true`, question auto-submits when audio ends
- **No replay**: Audio can only be played once in timed mode (no pause/restart/seek)
- **Color feedback**: Progress bar changes color as audio plays (green → yellow → orange → red)
- **Unanswered handling**: If audio ends with no selection, submits -1 (wrong answer)

## Critical Conventions

### File Editing Protocol
**NEVER use shell commands like `cat`, `echo >`, or `rm` for file content manipulation**. Always use native tools, for example:
- `create_file` for new files
- `replace_string_in_file` for edits (include 3-5 lines context)
- `multi_replace_string_in_file` for batch edits

### Component Patterns
- **Lucide React icons**: Used consistently (e.g., `Trophy`, `Flame`, `Crown`). NO Font Awesome, NO emojis
- **Framer Motion**: All animations use `motion.*` components with `AnimatePresence` for mount/unmount
- **clsx**: Use for conditional className logic, never manual string interpolation
- **Layout**: All pages wrapped in `<Layout>` component (provides container + padding)

### Styling Conventions
- **Tailwind v3** (not v4): Standard utility classes
- **Theme colors**: Use semantic names (`primary`, `secondary`, `error`) defined in `tailwind.config.js`
- **No inline styles**: Everything via Tailwind utilities
- **Responsive**: Mobile-first with `md:` breakpoints

### Data Import & Deduplication
- CSV import via PapaParse with header row
- **Content hashing**: Concatenate `prompt + options.join('')` to detect duplicates on import
- Expected CSV columns: `Prompt`, `A`, `B`, `C`, `D`, `Correct Answer`

## Key Developer Workflows

### Build & Dev
```bash
npm run dev    # Vite dev server (http://localhost:5173)
npm run build  # TypeScript check + production build
npm run preview # Preview production build
```

### Database Management
- **Seeding**: `src/db/seed.ts` handles initial data import from CSV files
- **CSV location**: `src/data/oral/TCF Canada Listen.csv` and `src/data/reading/TCF Canada Reading.csv`
- **Schema migrations**: Dexie version system with `.upgrade()` callbacks for schema changes
- **Current version**: v3 (added `wrongQuestionIds` to exam results)

### Testing Features
- **Dashboard modes**: Quick start buttons for Exam, Practice All, Smart Review, Random Practice, Recent Mistakes
- **Admin panel**: `/admin` route with tabs for Statistics, Questions, and History
- **Question filtering**: Search, exam type filter, and mastery filter (mastered/learning/new/struggling)
- **Test history**: View all past exams with score, time, and option to review wrong answers

## Common Pitfalls & Solutions

1. **Session summary showing wrong totals**: Filter `sessionQuestions` by `currentSession.answers[id] !== undefined` to only count answered questions
2. **Database migration errors**: Increment Dexie version number and add `.upgrade()` callback when changing schema
3. **Answer selection state**: In delayed feedback mode, store selection locally first, commit on "Next"
4. **Icon choices**: User prefers creative, non-generic icons (Lucide provides good variety). **NEVER use emojis**
5. **Color for selections**: Use blue (`border-blue-500`) for pending selections when immediate feedback is OFF (green = correct, red = incorrect)
6. **Time tracking**: Always pass `timeSpentMs` to `answerQuestion()` - calculate from `questionStartTime` ref
7. **Audio player state**: In timed mode, track `hasAudioPlayed` to prevent replays
8. **Dropdown menus**: Use custom dropdowns with `AnimatePresence` and backdrop for click-outside handling

## Project-Specific Features

### Motivational Easter Eggs
- Percentage-based messages with themed icons (Crown for 100%, Flame for 90%+, etc.)
- 100% score triggers confetti animation via `canvas-confetti` library
- Icon displayed in circular container above message

### Question Management
- Soft delete via `isEnabled` flag (keeps question in DB, excludes from tests)
- Expandable cards show all options with correct answer highlighted
- Content hash prevents duplicate imports

### Admin Dashboard Features
- **Statistics Tab**: Overview cards with mastery breakdown, clickable to filter questions
- **Questions Tab**: Searchable, filterable list with mastery badges and expandable details
- **History Tab**: Paginated exam results with detailed performance metrics
- **Mastery Filter**: Custom dropdown with badge-styled options (All, Mastered, Learning, New, Struggling)
- **Review Status**: Color-coded indicators (green=mastered, yellow=learning, blue=new, red=struggling)

### Audio Player Component
- **Standard mode**: Full controls (play/pause, restart, seek)
- **Timed mode**: Single play only, no pause/restart/seek, color-changing progress bar
- **Auto-advance**: Triggers `onEnded` callback for timed questions

## File Organization
```
src/
├── components/         # React components (Dashboard, TestSession, AudioPlayer, AdminDashboard, etc.)
├── store/              # Zustand store (single file for UI state)
├── db/                 # Dexie database setup and seeding
├── router.tsx          # TanStack Router configuration with page transitions
├── types.ts            # TypeScript interfaces (Question, TestSession, etc.)
├── utils/              # Helper functions (spacedRepetition.ts)
├── data/               # CSV files (oral/ and reading/ subdirectories)
└── App.tsx             # Root component with database initialization
```

## Dependencies
- **React 19**: Latest React with improved performance
- **TanStack Router**: Type-safe routing with nested routes
- **Dexie**: IndexedDB wrapper with reactive queries
- **Framer Motion**: Declarative animations
- **Lucide React**: Icon library (consistent style)
- **Zustand**: Lightweight state management
- **PapaParse**: CSV parsing for data import
- **canvas-confetti**: Confetti animation for 100% scores
- **Tailwind CSS v3**: Utility-first styling

## When Making Changes
1. Always read existing component structure before editing
2. Verify TypeScript types match database schema (check `src/types.ts` and `src/db/database.ts`)
3. Test both immediate and delayed feedback modes
4. Test timed audio mode for oral questions (auto-advance behavior)
5. Check mobile responsiveness (most users study on phones)
6. Preserve the "Midnight Terminal" aesthetic - dark + neon green
7. Use `useLiveQuery` for reactive database queries in components
8. After changes, run `npm run build` to ensure no errors; if it is a very small change you can skip this step
9. If everything works and the user confirms, proceed to commit and push the changes
