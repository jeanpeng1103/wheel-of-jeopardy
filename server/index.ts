import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDb } from './db.js';
import { seedDatabase } from './seed.js';
import { exportContentData, importContentData } from './contentSync.js';
import categoriesRouter from './routes/categories.js';
import questionsRouter from './routes/questions.js';
import mediaRouter, { UPLOAD_DIR } from './routes/media.js';

// Stateful game engine functions imported from your migrated modules
import { initGame } from './game/scoring.js';
import { pickRandomSectorIndex } from './game/wheel.js';
import { 
  answerQuestion, 
  continueAfterRoundEnd, 
  respondToTokenPrompt, 
  selectCategory, 
  selectQuestion, 
  spinWheel 
} from './game/engine.js';
import type { GameState } from './game/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// Single-session master game state machine hosted safely in Node memory
let gameState: GameState | null = null;

// ==========================================
// MIDDLEWARES & TELEMETRY LOGGERS
// ==========================================
app.use(cors());
app.use(express.json());

// Global Response Interceptor Middleware to stream outgoing states to Docker logs
app.use((req, res, next) => {
  const oldJson = res.json;
  res.json = function (body) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] 📤 ENGINE RESPONSE to ${req.method} ${req.url}:`);
    console.log(JSON.stringify(body, null, 2));
    return oldJson.call(this, body);
  };
  next();
});

// Admin CRUD Routers
app.use('/api/categories', categoriesRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/media', mediaRouter);
app.use('/uploads', express.static(UPLOAD_DIR));

// ==========================================
// STATEFUL GAME ENGINE ENDPOINTS
// ==========================================

// 1. Initialize match using fresh categories and questions from SQLite
// server/index.ts -> Inside the app.post('/api/game/start') route

// server/index.ts -> Inside the app.post('/api/game/start') route

app.post('/api/game/start', (req, res) => {
  const { playerNames, spins, spinMode } = req.body;
  const db = getDb();

  // 1. Fetch rows from SQLite
  const dbCategories = db.prepare('SELECT * FROM categories').all() as any[];
  const dbQuestions = db.prepare('SELECT * FROM questions').all() as any[];

  // 2. Data Transformer: Polyfill both ApiQuestion flat fields AND BoardQuestion nested fields
  const mappedQuestions = dbQuestions.map(q => ({
    // Keep flat fields for engine matching rules
    id: q.id,
    category_id: q.category_id,
    prompt: q.prompt,
    point_value: q.point_value,
    option_a: q.option_a,
    option_b: q.option_b,
    option_c: q.option_c,
    correct_option: q.correct_option,
    media_type: q.media_type,
    media_url: q.media_url,

    // Add structural camelCase properties for components and QuestionModal
    basePointValue: q.point_value,
    correctOption: q.correct_option,
    options: [q.option_a, q.option_b, q.option_c] as [string, string, string], // <-- Restores text answers
    mediaType: q.media_type,
    mediaUrl: q.media_url,
  }));

  // 3. Pass complete structures to engine
  gameState = initGame(playerNames, dbCategories, mappedQuestions as any, spins, spinMode);
  res.json(gameState);
});
// 2. Wheel Spin Pipeline
app.post('/api/game/spin', (req, res) => {
  if (!gameState) return res.status(400).json({ error: 'No game active' });
  if (gameState.spinsRemaining <= 0) {
    res.status(409).json(gameState);
    return;
  }

  const sectorIndex = pickRandomSectorIndex(gameState.wheelSectors);
  gameState = spinWheel(gameState, sectorIndex);
  res.json(gameState);
});

// 3. Choice Selection (Player's/Opponent's Choice)
app.post('/api/game/select-category', (req, res) => {
  if (!gameState) return res.status(400).json({ error: 'No game active' });
  const { categoryIndex } = req.body;

  gameState = selectCategory(gameState, categoryIndex);
  res.json(gameState);
});

// 4. Grid Coordinate Selection
app.post('/api/game/select-question', (req, res) => {
  if (!gameState) return res.status(400).json({ error: 'No game active' });
  const { categoryIndex, rowIndex } = req.body;

  gameState = selectQuestion(gameState, categoryIndex, rowIndex);
  res.json(gameState);
});

// 5. Check Answer Submission
app.post('/api/game/answer', (req, res) => {
  if (!gameState) return res.status(400).json({ error: 'No game active' });
  const { selectedOption } = req.body;

  gameState = answerQuestion(gameState, selectedOption);
  res.json(gameState);
});

// 6. Token Prompt Confirmation/Decline Interceptor
app.post('/api/game/respond-token', (req, res) => {
  if (!gameState) return res.status(400).json({ error: 'No game active' });
  const { useToken } = req.body;

  gameState = respondToTokenPrompt(gameState, useToken);
  res.json(gameState);
});

// 7. Advance across round boundaries
app.post('/api/game/continue-round', (req, res) => {
  if (!gameState) return res.status(400).json({ error: 'No game active' });

  gameState = continueAfterRoundEnd(gameState);
  res.json(gameState);
});

// ==========================================
// SEEDING STRATEGY ON FIRST BOOT
// ==========================================
app.post('/api/seed', (_req, res) => {
  const result = seedDatabase();
  exportContentData();
  res.json({ message: 'Database seeded', ...result });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', matchRunning: !!gameState });
});

// Load whatever question/category data is tracked in git
// (content/question-data.json) so a fresh `git pull` + `npm run dev` picks up
// teammates' edits, including images they uploaded and pushed. Falls back to
// the hardcoded sample set only if that file doesn't exist yet.
const db = getDb();
const loadedFromContentFile = importContentData();
if (!loadedFromContentFile) {
  const count = db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number };
  if (count.c === 0) {
    seedDatabase();
    exportContentData();
    console.log('Seeded database with initial records and wrote content/question-data.json.');
  }
} else {
  console.log('Loaded question data from content/question-data.json.');
}

// ==========================================
// PRODUCTION FRONTEND HOSTING
// ==========================================
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Wheel of Jeopardy engine running on http://localhost:${PORT}`);
});