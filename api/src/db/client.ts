import Database from "better-sqlite3";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
let db: Database.Database | null = null;

export function initDb(
  path: string = process.env.DATABASE_PATH ?? "./mirror.db",
): void {
  db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  const schema = readFileSync(
    join(__dirname, "migrations/001_initial.sql"),
    "utf-8",
  );
  db.exec(schema);
  try {
    const schema002 = readFileSync(
      join(__dirname, "migrations/002_genome.sql"),
      "utf-8",
    );
    db.exec(schema002);
  } catch {
    /* colonne già esistenti */
  }
  try {
    const schema003 = readFileSync(
      join(__dirname, "migrations/003_semantic_engine.sql"),
      "utf-8",
    );
    db.exec(schema003);
  } catch {
    /* colonne già esistenti */
  }
}

export function getDb(): Database.Database {
  if (!db) throw new Error("Database not initialized. Call initDb() first.");
  return db;
}

export function closeDb(): void {
  db?.close();
  db = null;
}
