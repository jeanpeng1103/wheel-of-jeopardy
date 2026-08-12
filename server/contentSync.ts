// Keeps the question/category repository in sync with a git-tracked JSON file
// (content/question-data.json), so admin edits made on one machine — including
// uploaded image/video references — travel through `git push`/`git pull` instead
// of living only in the local, gitignored SQLite database.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDb } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const CONTENT_PATH = path.join(__dirname, '..', 'content', 'question-data.json');

interface ExportedQuestion {
  prompt: string;
  option_a: string;
  option_b: string;
  option_c: string;
  correct_option: number;
  point_value: number;
  media_type: 'image' | 'video' | null;
  media_url: string | null;
}

interface ExportedCategory {
  name: string;
  questions: ExportedQuestion[];
}

/** Dump the current DB contents to content/question-data.json (tracked in git). */
export function exportContentData(): void {
  const db = getDb();
  const categories = db.prepare('SELECT id, name FROM categories ORDER BY id').all() as {
    id: number;
    name: string;
  }[];
  const questions = db.prepare('SELECT * FROM questions ORDER BY id').all() as {
    category_id: number;
    prompt: string;
    option_a: string;
    option_b: string;
    option_c: string;
    correct_option: number;
    point_value: number;
    media_type: 'image' | 'video' | null;
    media_url: string | null;
  }[];

  const data: ExportedCategory[] = categories.map((category) => ({
    name: category.name,
    questions: questions
      .filter((q) => q.category_id === category.id)
      .map(({ prompt, option_a, option_b, option_c, correct_option, point_value, media_type, media_url }) => ({
        prompt,
        option_a,
        option_b,
        option_c,
        correct_option,
        point_value,
        media_type,
        media_url,
      })),
  }));

  fs.mkdirSync(path.dirname(CONTENT_PATH), { recursive: true });
  fs.writeFileSync(CONTENT_PATH, `${JSON.stringify(data, null, 2)}\n`);
}

/**
 * Replace the DB contents with whatever is in content/question-data.json.
 * Returns false (no-op) if that file doesn't exist yet.
 */
export function importContentData(): boolean {
  if (!fs.existsSync(CONTENT_PATH)) return false;

  const data = JSON.parse(fs.readFileSync(CONTENT_PATH, 'utf-8')) as ExportedCategory[];
  const db = getDb();

  const insertCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
  const insertQuestion = db.prepare(`
    INSERT INTO questions
      (category_id, prompt, option_a, option_b, option_c, correct_option, point_value, media_type, media_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const importAll = db.transaction(() => {
    db.exec('DELETE FROM questions');
    db.exec('DELETE FROM categories');

    for (const category of data) {
      const result = insertCategory.run(category.name);
      const categoryId = result.lastInsertRowid as number;
      for (const q of category.questions) {
        insertQuestion.run(
          categoryId,
          q.prompt,
          q.option_a,
          q.option_b,
          q.option_c,
          q.correct_option,
          q.point_value,
          q.media_type ?? null,
          q.media_url ?? null,
        );
      }
    }
  });

  importAll();
  return true;
}
