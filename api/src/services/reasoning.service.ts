import { getDb } from "../db/client.js";
import { generateInsights } from "../agents/reasoning.agent.js";
import { randomUUID } from "crypto";
import type { Insight } from "../types.js";

export async function runReasoning(): Promise<void> {
  const db = getDb();

  const planets = db
    .prepare("SELECT id, name FROM planets WHERE confirmed = 1")
    .all() as { id: string; name: string }[];

  const recentNotes = db
    .prepare("SELECT text FROM notes ORDER BY created_at DESC LIMIT 50")
    .all() as { text: string }[];

  const planetsWithSamples = planets.map((p) => {
    const samples = db
      .prepare(
        "SELECT text FROM notes WHERE planet_id = ? ORDER BY created_at DESC LIMIT 5",
      )
      .all(p.id) as { text: string }[];
    return {
      ...p,
      note_count: (
        db
          .prepare("SELECT COUNT(*) as n FROM notes WHERE planet_id = ?")
          .get(p.id) as { n: number }
      ).n,
      sample_notes: samples.map((s) => s.text),
    };
  });

  const totalNotes = (
    db.prepare("SELECT COUNT(*) as n FROM notes").get() as { n: number }
  ).n;

  const rawInsights = await generateInsights({
    planets: planetsWithSamples,
    recent_notes: recentNotes.map((n) => n.text),
    total_notes: totalNotes,
  });

  for (const insight of rawInsights) {
    db.prepare(
      `
      INSERT INTO insights (id, type, title, body, planet_ids, surface_layer)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    ).run(
      randomUUID(),
      insight.type,
      insight.title,
      insight.body,
      JSON.stringify(insight.planet_ids),
      insight.surface_layer ?? "mente",
    );
  }

  db.prepare(
    "UPDATE semantic_engine_state SET last_insight_at = datetime('now') WHERE id = 1",
  ).run();
  console.log(`[Reasoning] Generated ${rawInsights.length} insights`);
}

export function getUnsurfacedInsights(): Insight[] {
  const rows = getDb()
    .prepare(
      `SELECT * FROM insights WHERE seen = 0 AND surface_layer = 'mente'
    ORDER BY created_at DESC LIMIT 3`,
    )
    .all() as Record<string, unknown>[];
  return rows.map(
    (r) =>
      ({
        ...r,
        planet_ids: JSON.parse(r.planet_ids as string),
        seen: Boolean(r.seen),
      }) as Insight,
  );
}

export function markInsightSeen(insightId: string): void {
  getDb().prepare("UPDATE insights SET seen = 1 WHERE id = ?").run(insightId);
}
