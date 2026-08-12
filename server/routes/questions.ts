import { Router } from 'express';
import { getDb, QuestionRow } from '../db.js';
import { exportContentData } from '../contentSync.js';

const router = Router();
const VALID_POINTS = [200, 400, 600, 800, 1000];

router.get('/', (req, res) => {
  const db = getDb();
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;

  if (categoryId) {
    const questions = db
      .prepare('SELECT * FROM questions WHERE category_id = ? ORDER BY point_value')
      .all(categoryId) as QuestionRow[];
    res.json(questions);
    return;
  }

  const questions = db
    .prepare(`
      SELECT q.*, c.name as category_name
      FROM questions q
      JOIN categories c ON c.id = q.category_id
      ORDER BY c.name, q.point_value
    `)
    .all();
  res.json(questions);
});

const VALID_MEDIA_TYPES = ['image', 'video'];

router.post('/', (req, res) => {
  const { category_id, prompt, option_a, option_b, option_c, correct_option, point_value, media_type, media_url } =
    req.body;

  if (!category_id || !prompt || !option_a || !option_b || !option_c) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }
  if (correct_option < 0 || correct_option > 2) {
    res.status(400).json({ error: 'correct_option must be 0, 1, or 2' });
    return;
  }
  if (!VALID_POINTS.includes(point_value)) {
    res.status(400).json({ error: 'point_value must be 200, 400, 600, 800, or 1000' });
    return;
  }
  if (media_type && !VALID_MEDIA_TYPES.includes(media_type)) {
    res.status(400).json({ error: "media_type must be 'image' or 'video'" });
    return;
  }

  const db = getDb();
  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id);
  if (!category) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }

  const result = db
    .prepare(`
      INSERT INTO questions (category_id, prompt, option_a, option_b, option_c, correct_option, point_value, media_type, media_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(category_id, prompt, option_a, option_b, option_c, correct_option, point_value, media_type ?? null, media_url ?? null);

  exportContentData();
  res.status(201).json({ id: result.lastInsertRowid, ...req.body });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const { category_id, prompt, option_a, option_b, option_c, correct_option, point_value, media_type, media_url } =
    req.body;

  if (!category_id || !prompt || !option_a || !option_b || !option_c) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }
  if (correct_option < 0 || correct_option > 2) {
    res.status(400).json({ error: 'correct_option must be 0, 1, or 2' });
    return;
  }
  if (!VALID_POINTS.includes(point_value)) {
    res.status(400).json({ error: 'point_value must be 200, 400, 600, 800, or 1000' });
    return;
  }
  if (media_type && !VALID_MEDIA_TYPES.includes(media_type)) {
    res.status(400).json({ error: "media_type must be 'image' or 'video'" });
    return;
  }

  const db = getDb();
  const result = db
    .prepare(`
      UPDATE questions
      SET category_id = ?, prompt = ?, option_a = ?, option_b = ?, option_c = ?, correct_option = ?, point_value = ?, media_type = ?, media_url = ?
      WHERE id = ?
    `)
    .run(category_id, prompt, option_a, option_b, option_c, correct_option, point_value, media_type ?? null, media_url ?? null, id);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Question not found' });
    return;
  }
  exportContentData();
  res.json({ id, ...req.body });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  const result = db.prepare('DELETE FROM questions WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Question not found' });
    return;
  }
  exportContentData();
  res.status(204).send();
});

export default router;
