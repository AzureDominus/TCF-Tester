# TCF Tester - AI Agent Instructions

## Project Overview
TCF Tester is a gamified study app for test-taking with spaced repetition, built with React, TypeScript, Vite, Tailwind CSS v3, and Zustand for state management. The app features a "Midnight Terminal" aesthetic (dark background `#0a0a0a` with neon green accents `#ccff00`).

## Architecture & Data Flow

### State Management (Zustand with Persist)
- **Single source of truth**: `src/store/useStore.ts` manages all app state
- **Persisted state**: Questions, stats, and session data persist to localStorage with versioned migrations
- **Critical pattern**: When updating `TestSession` or core types, increment `version` in persist config and add migration logic to prevent "couldn't be migrated" errors
- **State structure**:
  - `questions`: Array of Question objects with `isEnabled` flag for soft-delete
  - `stats`: Global stats + per-question stats (Leitner system tracking)
  - `currentSession`: Active test session or null (drives view switching in `App.tsx`)

### View State Machine (App.tsx)
```tsx
// Three-state navigation pattern:
{!currentSession && <Dashboard />}              // Landing/config
{currentSession?.isActive && <TestSession />}   // Active test
{currentSession && !currentSession.isActive && <SessionSummary />}  // Results
```

### Question Answer Tracking
- **Critical distinction**: `currentSession.answers` is a `Record<questionId, {selectedOriginalIndex, isCorrect, timestamp}>`, NOT an array
- **Shuffled options**: Each question has a `shuffledOptionsMap` that maps display indices to original indices (A=0, B=1, C=2, D=3)
- **Answer flow**:
  1. User clicks option → store `displayIndex`
  2. If immediate feedback: call `answerQuestion(questionId, displayIndex)` → maps to original index → updates stats
  3. If delayed feedback: store locally, only commit on "Next" button

### Spaced Repetition Logic
- Uses simple exponential backoff: `2^consecutiveCorrect * 1day`
- `calculateNextReview()` in `src/utils/spacedRepetition.ts` sets future review timestamp
- Dashboard "Due for Review" counts questions where `nextReviewAt <= now`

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

### Testing Features
- **Custom tests**: Dashboard → "Custom Test" modal (question count + feedback toggle)
- **Redo mistakes**: After session complete, "Redo Mistakes" starts new session with wrong answers only
- **Question manager**: Dashboard → "Manage Questions" → expandable list with toggle/delete

## Common Pitfalls & Solutions

1. **Session summary showing wrong totals**: Filter `sessionQuestions` by `currentSession.answers[id] !== undefined` to only count answered questions
2. **Migration errors on load**: Increment `version` in useStore persist config and add migration function
3. **Answer selection state**: In delayed feedback mode, store selection locally first, commit on "Next"
4. **Icon choices**: User prefers creative, non-generic icons (Lucide provides good variety)
5. **Color for selections**: Use blue (`border-blue-500`) for pending selections when immediate feedback is OFF (green = correct, red = incorrect)

## Project-Specific Features

### Motivational Easter Eggs
- Percentage-based messages with themed icons (Crown for 100%, Flame for 90%+, etc.)
- 100% score triggers confetti animation via `canvas-confetti` library
- Icon displayed in circular container above message

### Question Management
- Soft delete via `isEnabled` flag (keeps question in DB, excludes from tests)
- Expandable cards show all options with correct answer highlighted
- Content hash prevents duplicate imports

### Test Modes
- `all`: Random selection from enabled questions
- `spaced-repetition`: Only due questions (or all if none due)
- `review-wrong`: Re-test previous session's mistakes
- `custom`: User-specified count + feedback toggle

## File Organization
```
src/
├── components/         # React components (Dashboard, TestSession, etc.)
├── store/              # Zustand store (single file)
├── types.ts            # TypeScript interfaces (Question, TestSession, etc.)
├── utils/              # Helper functions (spacedRepetition.ts)
├── data/               # Static data (defaultQuestions.ts - sample CSV)
└── App.tsx             # Root component with view routing logic
```

## When Making Changes
1. Always read existing component structure before editing
2. Verify TypeScript types match store structure (especially `answers` vs `wrongAnswers`)
3. Test both immediate and delayed feedback modes
4. Check mobile responsiveness (most users study on phones)
5. Preserve the "Midnight Terminal" aesthetic - dark + neon green
6. After changes, run `npm run build` to ensure no errors; if it is a very small change you can skip this step.
7. If everything works and the user confirms, proceed to commit and push the changes.
