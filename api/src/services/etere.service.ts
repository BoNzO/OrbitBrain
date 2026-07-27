import { getDb } from "../db/client.js";
import { generateEmbedding } from "../agents/embedding.agent.js";

interface SearchOptions {
  limit?: number;
  planetId?: string;
}

export interface EtereSearchResult {
  capture_id: string;
  planet_id: string;
  planet_name: string;
  content: string;
  source: string;
  similarity: number;
  created_at: string;
}

function textFallbackSearch(
  db: ReturnType<typeof getDb>,
  query: string,
  limit: number,
  planetId?: string,
): EtereSearchResult[] {
  let sql = `
    SELECT n.id, n.text AS raw_text, n.source, n.planet_id, n.created_at,
           p.name AS planet_name
    FROM notes n
    JOIN planets p ON n.planet_id = p.id
    WHERE n.text LIKE ? OR n.ocr_text LIKE ?
  `;
  const params: (string | number)[] = [`%${query}%`, `%${query}%`];
  if (planetId) {
    sql += " AND n.planet_id = ?";
    params.push(planetId);
  }
  sql += " ORDER BY n.created_at DESC LIMIT ?";
  params.push(limit);

  const rows = db.prepare(sql).all(...params) as Array<{
    id: string;
    raw_text: string;
    source: string;
    planet_id: string;
    planet_name: string;
    created_at: string;
  }>;

  return rows.map((r) => ({
    capture_id: r.id,
    planet_id: r.planet_id,
    planet_name: r.planet_name,
    content: r.raw_text,
    source: r.source,
    similarity: 0,
    created_at: r.created_at,
  }));
}

export async function indexNote(noteId: string): Promise<void> {
  const db = getDb();
  const note = db
    .prepare(
      "SELECT text, ocr_text, vec_rowid, etere_indexed FROM notes WHERE id = ?",
    )
    .get(noteId) as {
    text: string;
    ocr_text: string | null;
    vec_rowid: number | null;
    etere_indexed: number;
  } | null;
  if (!note || note.etere_indexed) return;

  const indexText = note.ocr_text ? `${note.text} ${note.ocr_text}` : note.text;
  const embedding = await generateEmbedding(indexText);
  if (embedding.values.length === 0) return;

  const embeddingJson = JSON.stringify(embedding.values);

  if (note.vec_rowid) {
    // Re-index: replace existing vector
    db.prepare("UPDATE notes_vec SET embedding = ? WHERE rowid = ?").run(
      embeddingJson,
      note.vec_rowid,
    );
  } else {
    // New index: insert and store rowid
    db.prepare("INSERT INTO notes_vec(embedding) VALUES (?)").run(
      embeddingJson,
    );
    const lastRowId = db.prepare("SELECT last_insert_rowid() as id").get() as {
      id: number;
    };
    db.prepare(
      "UPDATE notes SET etere_indexed = 1, vec_rowid = ? WHERE id = ?",
    ).run(lastRowId.id, noteId);
  }
}

export async function indexIntentById(intentId: string): Promise<void> {
  const db = getDb();
  const intent = db
    .prepare("SELECT text FROM intents WHERE id = ?")
    .get(intentId) as { text: string } | null;
  if (!intent) return;

  const embedding = await generateEmbedding(intent.text);
  if (embedding.values.length === 0) return;

  const embeddingJson = JSON.stringify(embedding.values);

  db.prepare("INSERT INTO intents_vec(embedding) VALUES (?)").run(
    embeddingJson,
  );
  const lastRowId = db.prepare("SELECT last_insert_rowid() as id").get() as {
    id: number;
  };

  db.prepare("UPDATE intents SET vec_rowid = ? WHERE id = ?").run(
    lastRowId.id,
    intentId,
  );
}

export async function indexPendingNotes(batchSize = 50): Promise<number> {
  const db = getDb();
  const pending = db
    .prepare(
      `SELECT id FROM notes WHERE etere_indexed = 0 AND text != '' LIMIT ?`,
    )
    .all(batchSize) as { id: string }[];
  let indexed = 0;
  // Process in batches of 5 in parallel
  for (let i = 0; i < pending.length; i += 5) {
    const batch = pending.slice(i, i + 5);
    const results = await Promise.allSettled(
      batch.map(({ id }) => indexNote(id)),
    );
    for (const r of results) {
      if (r.status === "fulfilled") indexed++;
    }
  }
  return indexed;
}

export async function searchEtere(
  query: string,
  options: SearchOptions = {},
): Promise<EtereSearchResult[]> {
  const db = getDb();
  const { limit = 10, planetId } = options;
  const queryEmbedding = await generateEmbedding(query);

  // Text fallback if embedding model not loaded
  if (queryEmbedding.values.length === 0) {
    return textFallbackSearch(db, query, limit, planetId);
  }

  // Vector search via sqlite-vec
  let sql = `
    SELECT n.id, n.text AS raw_text, n.source, n.planet_id, n.created_at,
           p.name AS planet_name, vec.distance
    FROM notes_vec vec
    JOIN notes n ON vec.rowid = n.vec_rowid
    JOIN planets p ON n.planet_id = p.id
    WHERE vec.embedding MATCH ?
  `;
  const params: (string | number | Float32Array)[] = [
    JSON.stringify(queryEmbedding.values),
  ];
  if (planetId) {
    sql += " AND n.planet_id = ?";
    params.push(planetId);
  }
  // vec0 requires a row-limiting constraint via k = ?
  sql += " AND k = ? ORDER BY vec.distance";
  params.push(limit);

  try {
    const rows = db.prepare(sql).all(...params) as Array<{
      id: string;
      raw_text: string;
      source: string;
      planet_id: string;
      planet_name: string;
      distance: number | null;
      created_at: string;
    }>;

    if (rows.length > 0) {
      return rows.map((r) => ({
        capture_id: r.id,
        planet_id: r.planet_id,
        planet_name: r.planet_name,
        content: r.raw_text,
        source: r.source,
        similarity: r.distance != null ? 1 / (1 + r.distance) : 0,
        created_at: r.created_at,
      }));
    }
  } catch {
    // Vector table empty or not available — fall through to text search
  }

  return textFallbackSearch(db, query, limit, planetId);
}

export function getEtereStats() {
  const db = getDb();
  const indexed = (
    db
      .prepare("SELECT COUNT(*) as n FROM notes WHERE etere_indexed = 1")
      .get() as { n: number }
  ).n;
  const pending = (
    db
      .prepare("SELECT COUNT(*) as n FROM notes WHERE etere_indexed = 0")
      .get() as { n: number }
  ).n;
  return { indexed, pending, total: indexed + pending };
}
