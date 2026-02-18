# ReviewAI - Interview Feedback Generator

## Overview
AI-powered interview feedback tool that helps interviewers craft professional, constructive evaluations. Users enter interview questions and candidate response sentiments (positive/negative), and the app generates tailored feedback using OpenAI.

## Recent Changes
- 2026-02-18: Replaced bookmarklet with Screen Reader tool - uses browser screen sharing + OpenAI vision to read interview questions from screenshots
- 2026-02-18: Added `/api/analyze-screenshot` endpoint using OpenAI vision API (gpt-5.1 with image input)
- 2026-02-18: Added ScreenReader component with screen capture, question detection, sentiment controls, and copy-paste feedback
- 2026-02-18: Increased Express body limit to 50mb for screenshot payloads
- 2026-02-18: Added CORS headers to all `/api` routes
- 2026-02-16: Added Collective Summary feature (frontend UI + hook) to generate consolidated interview summaries from recent history
- 2026-02-16: Added data-testid attributes to interactive elements for testing
- 2026-02-16: Fixed GenerateFeedbackRequest type re-export from shared/routes.ts

## Project Architecture

### Stack
- **Frontend**: React + Vite + TypeScript, Tailwind CSS, shadcn/ui, framer-motion, wouter routing
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI**: OpenAI API (via Replit AI Integrations) - text generation + vision

### Structure
```
shared/
  schema.ts       - Drizzle DB schema, types
  routes.ts       - API route definitions with Zod validation
server/
  routes.ts       - Express route handlers
  storage.ts      - Database CRUD operations
  openai.ts       - AI feedback generation + screenshot analysis (vision)
client/src/
  pages/Home.tsx  - Main page
  pages/Tools.tsx - Screen Reader tool page
  components/
    feedback/     - FeedbackForm, ResultCard, HistoryList, CollectiveSummary, ScreenReader
    layout/       - Header
  hooks/
    use-feedback.ts - React Query hooks for feedback API
```

### Key Features
1. **Feedback Generator**: Enter question + sentiment -> AI generates professional feedback
2. **History**: View past feedback entries with sentiment badges
3. **Collective Summary**: Generate a consolidated summary from recent feedback history
4. **Deduplication**: Uses question hashing to avoid repeating similar feedback
5. **Screen Reader Tool**: Share screen -> capture screenshot -> AI reads questions -> generate feedback -> copy/paste

### API Endpoints
- `GET /api/feedback-history` - Fetch all feedback entries
- `POST /api/generate-feedback` - Generate single feedback (body: { question, sentiment })
- `POST /api/generate-collective-feedback` - Generate consolidated summary (body: { limit })
- `POST /api/analyze-screenshot` - Vision API to extract questions from screenshot (body: { image: base64 })
- `GET /api/bookmarklet.js` - Legacy: serves injectable script with dynamic API base URL

## User Preferences
- Uses glass-card styling pattern for cards
- Playfair Display font for headings, Inter for body
- Professional blue primary color scheme with gold accent
