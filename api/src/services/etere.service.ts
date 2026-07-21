import { getDb } from "../db/client.js";
import { generateEmbedding, topKSimilar } from "../agents/embedding.agent.js";

interface SearchOptions {
  limit?: number;
  minSimilarity?: number;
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

export async function indexNote(noteId: string): Promise<void> {
  const db = getDb();
  const note = db
    .prepare("SELECT text, etere_indexed FROM notes WHERE id = ?")
    .get(noteId) as { text: string; etere_indexed: number } | null;
  if (!note || note.etere_indexed) return;
  const embedding = await generateEmbedding(note.text);
  db.prepare(
    "UPDATE notes SET embedding = ?, etere_indexed = 1 WHERE id = ?",
  ).run(JSON.stringify(embedding.values), noteId);
}

export async function indexPendingNotes(batchSize = 50): Promise<number> {
  const db = getDb();
  const pending = db
    .prepare(
      `SELECT id FROM notes WHERE etere_indexed = 0 AND text != '' LIMIT ?`,
    )
    .all(batchSize) as { id: string }[];
  let indexed = 0;
  for (const { id } of pending) {
    try {
      await indexNote(id);
      indexed++;
      await new Promise((r) => setTimeout(r, 100));
    } catch (err) {
      console.error(`[Etere] Failed note ${id}:`, err);
    }
  }
  return indexed;
}

export async function searchEtere(
  query: string,
  options: SearchOptions = {},
): Promise<EtereSearchResult[]> {
  const db = getDb();
  const { limit = 10, minSimilarity = 0.3, planetId } = options;
  const queryEmbedding = await generateEmbedding(query);

  let sql = `
    SELECT n.id, n.text as raw_text, n.source, n.planet_id, n.embedding, n.created_at,
           p.name as planet_name
    FROM notes n JOIN planets p ON n.planet_id = p.id
    WHERE n.etere_indexed = 1 AND n.embedding IS NOT NULL
  `;
  const params: string[] = [];
  if (planetId) {
    sql += " AND n.planet_id = ?";
    params.push(planetId);
  }

  const rows = db.prepare(sql).all(...params) as Array<{
    id: string;
    raw_text: string;
    source: string;
    planet_id: string;
    planet_name: string;
    embedding: string;
    created_at: string;
  }>;

  const candidates = rows.map((r) => ({
    ...r,
    embedding: JSON.parse(r.embedding) as number[],
  }));
  const ranked = topKSimilar(
    queryEmbedding.values,
    candidates,
    limit,
    minSimilarity,
  );

  return ranked.map((r) => ({
    capture_id: r.id,
    planet_id: r.planet_id,
    planet_name: r.planet_name,
    content: r.raw_text,
    source: r.source,
    similarity: r.similarity,
    created_at: r.created_at,
  }));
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
