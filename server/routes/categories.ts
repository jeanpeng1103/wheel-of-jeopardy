import { Router } from 'express';
import { getDb, CategoryRow } from '../db.js';
import { exportContentData } from '../contentSync.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDb();
  const categories = db.prepare('SELECT id, name FROM categories ORDER BY name').all() as CategoryRow[];
  res.json(categories);
});

router.post('/', (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'Name is required' });
    return;
  }

  try {
    const db = getDb();
    const result = db.prepare('INSERT INTO categories (name) VALUES (?)').run(name.trim());
    exportContentData();
    res.status(201).json({ id: result.lastInsertRowid, name: name.trim() });
  } catch {
    res.status(409).json({ error: 'Category name already exists' });
  }
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const { name } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'Name is required' });
    return;
  }

  try {
    const db = getDb();
    const result = db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(name.trim(), id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }
    exportContentData();
    res.json({ id, name: name.trim() });
  } catch {
    res.status(409).json({ error: 'Category name already exists' });
  }
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  const result = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  exportContentData();
  res.status(204).send();
});

export default router;
