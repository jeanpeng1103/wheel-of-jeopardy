import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDb } from './db.js';
import { seedDatabase } from './seed.js';
import categoriesRouter from './routes/categories.js';
import questionsRouter from './routes/questions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/categories', categoriesRouter);
app.use('/api/questions', questionsRouter);

app.post('/api/seed', (_req, res) => {
  const result = seedDatabase();
  res.json({ message: 'Database seeded', ...result });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Seed on first run if empty
const db = getDb();
const count = db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number };
if (count.c === 0) {
  seedDatabase();
  console.log('Seeded database with sample questions');
}

if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) res.status(404).json({ error: 'Not found' });
    });
  });
}

app.listen(PORT, () => {
  console.log(`Wheel of Jeopardy server running on http://localhost:${PORT}`);
});
