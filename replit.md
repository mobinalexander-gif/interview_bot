# ReviewAI - Interview Feedback Generator

## Overview
AI-powered interview feedback tool that helps interviewers craft professional, constructive evaluations. Users enter interview questions and candidate response sentiments (positive/negative), and the app generates tailored feedback using OpenAI.

## Recent Changes
- 2026-02-18: Added bookmarklet/injectable tool - serves `reviewai-inject.js` via `/api/bookmarklet.js`, new `/tools` page with install instructions
- 2026-02-18: Added CORS headers to all `/api` routes for cross-origin bookmarklet usage
- 2026-02-16: Added Collective Summary feature (frontend UI + hook) to generate consolidated interview summaries from recent history
- 2026-02-16: Added data-testid attributes to interactive elements for testing
- 2026-02-16: Fixed GenerateFeedbackRequest type re-export from shared/routes.ts

## Project Architecture

### Stack
- **Frontend**: React + Vite + TypeScript, Tailwind CSS, shadcn/ui, framer-motion, wouter routing
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI**: OpenAI API (via Replit AI Integrations)

### Structure
```
shared/
  schema.ts       - Drizzle DB schema, types
  routes.ts       - API route definitions with Zod validation
server/
  routes.ts       - Express route handlers
  storage.ts      - Database CRUD operations
  openai.ts       - AI feedback generation logic
client/src/
  pages/Home.tsx  - Main page
  pages/Tools.tsx - Bookmarklet install page
  components/
    feedback/     - FeedbackForm, ResultCard, HistoryList, CollectiveSummary
    layout/       - Header
  hooks/
    use-feedback.ts - React Query hooks for feedback API
```

### Key Features
1. **Feedback Generator**: Enter question + sentiment -> AI generates professional feedback
2. **History**: View past feedback entries with sentiment badges
3. **Collective Summary**: Generate a consolidated summary from recent feedback history
4. **Deduplication**: Uses question hashing to avoid repeating similar feedback
5. **Bookmarklet Tool**: Injectable script that adds AI feedback controls to external interview pages

### API Endpoints
- `GET /api/feedback-history` - Fetch all feedback entries
- `POST /api/generate-feedback` - Generate single feedback (body: { question, sentiment })
- `POST /api/generate-collective-feedback` - Generate consolidated summary (body: { limit })
- `GET /api/bookmarklet.js` - Serves injectable script with dynamic API base URL

## User Preferences
- Uses glass-card styling pattern for cards
- Playfair Display font for headings, Inter for body
- Professional blue primary color scheme with gold accent
