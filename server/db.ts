import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'woj.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      prompt TEXT NOT NULL,
      option_a TEXT NOT NULL,
      option_b TEXT NOT NULL,
      option_c TEXT NOT NULL,
      correct_option INTEGER NOT NULL CHECK(correct_option >= 0 AND correct_option <= 2),
      point_value INTEGER NOT NULL CHECK(point_value IN (200, 400, 600, 800, 1000)),
      media_type TEXT CHECK(media_type IN ('image', 'video')),
      media_url TEXT,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );
  `);

  const existingColumns = (database.prepare('PRAGMA table_info(questions)').all() as { name: string }[]).map(
    (c) => c.name,
  );
  if (!existingColumns.includes('media_type')) {
    database.exec("ALTER TABLE questions ADD COLUMN media_type TEXT CHECK(media_type IN ('image', 'video'))");
  }
  if (!existingColumns.includes('media_url')) {
    database.exec('ALTER TABLE questions ADD COLUMN media_url TEXT');
  }
}

export interface CategoryRow {
  id: number;
  name: string;
}

export interface QuestionRow {
  id: number;
  category_id: number;
  prompt: string;
  option_a: string;
  option_b: string;
  option_c: string;
  correct_option: number;
  point_value: number;
  media_type: 'image' | 'video' | null;
  media_url: string | null;
}
