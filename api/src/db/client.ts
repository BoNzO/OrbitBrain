import Database from "better-sqlite3";
import * as sqliteVec from "sqlite-vec";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { log } from "../services/logger.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
let db: Database.Database | null = null;

function runMigration(filename: string, context: string): void {
  try {
    const sql = readFileSync(join(__dirname, "migrations", filename), "utf-8");
    db!.exec(sql);
  } catch (err) {
    log.warn(`Migration ${filename} (${context}): ${err}`);
  }
}

export function initDb(
  path: string = process.env.DATABASE_PATH ?? "./mirror.db",
): void {
  db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  // Load sqlite-vec vector extension
  sqliteVec.load(db);

  const schema = readFileSync(
    join(__dirname, "migrations/001_initial.sql"),
    "utf-8",
  );
  db.exec(schema);
  runMigration("002_genome.sql", "colonne genome");
  runMigration("003_semantic_engine.sql", "tabelle semantic engine");
  runMigration("004_calendar.sql", "colonne calendario");
  runMigration("005_vectors.sql", "tabelle vettoriali");
  runMigration("006_vec_rowid.sql", "colonne vec_rowid");
  runMigration("007_image_url.sql", "colonne image_url");
  runMigration("008_ocr_text.sql", "colonne ocr_text");
}

export function getDb(): Database.Database {
  if (!db) throw new Error("Database not initialized. Call initDb() first.");
  return db;
}

export function closeDb(): void {
  db?.close();
  db = null;
}
