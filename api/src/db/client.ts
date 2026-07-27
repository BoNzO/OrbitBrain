import Database from "better-sqlite3";
import * as sqliteVec from "sqlite-vec";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { log } from "../services/logger.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
let db: Database.Database | null = null;

function runMigration(filename: string): void {
  // Skip if already applied
  const done = db!
    .prepare("SELECT 1 FROM schema_migrations WHERE name = ?")
    .get(filename);
  if (done) return;

  const sql = readFileSync(join(__dirname, "migrations", filename), "utf-8");
  try {
    db!.exec(sql);
    db!
      .prepare("INSERT INTO schema_migrations (name) VALUES (?)")
      .run(filename);
    log.info(`Migration ${filename} applied`);
  } catch (err: unknown) {
    const msg = (err as any)?.message ?? "";
    // "duplicate column" and "already exists" are expected for re-runs
    if (msg.includes("duplicate column") || msg.includes("already exists")) {
      log.info(`Migration ${filename}: already applied, marking as done`);
      try {
        db!
          .prepare("INSERT INTO schema_migrations (name) VALUES (?)")
          .run(filename);
      } catch {
        // race: another call already inserted
      }
    } else {
      log.error(`Migration ${filename} FAILED:`, err);
      throw err;
    }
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

  // Core schema (always runs, fully idempotent with IF NOT EXISTS)
  db.exec(readFileSync(join(__dirname, "migrations/001_initial.sql"), "utf-8"));

  // Create migration tracker
  db.exec(
    `CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)`,
  );

  // Apply incremental migrations once each
  const migrations = [
    "002_genome.sql",
    "003_semantic_engine.sql",
    "004_calendar.sql",
    "005_vectors.sql",
    "006_vec_rowid.sql",
    "007_image_url.sql",
    "008_ocr_text.sql",
  ];
  for (const m of migrations) runMigration(m);
}

export function getDb(): Database.Database {
  if (!db) throw new Error("Database not initialized. Call initDb() first.");
  return db;
}

export function closeDb(): void {
  db?.close();
  db = null;
}
