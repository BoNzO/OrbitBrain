import { getDb } from "../db/client.js";
import {
  generateEmbedding,
  cosineSimilarity,
} from "../agents/embedding.agent.js";
import {
  clusterNotes,
  detectMergeCandidate,
} from "../agents/clustering.agent.js";
import { randomUUID } from "crypto";

const INTER_PLANET_SIMILARITY_THRESHOLD = 0.75;

export function getPendingNoteCount(): number {
  return (
    getDb()
      .prepare("SELECT COUNT(*) as n FROM notes WHERE etere_indexed = 0")
      .get() as { n: number }
  ).n;
}

export async function runAggregation(): Promise<void> {
  const db = getDb();
  console.log("[Aggregator] Starting...");

  const pending = db
    .prepare("SELECT id, text FROM notes WHERE etere_indexed = 0 LIMIT 100")
    .all() as { id: string; text: string }[];

  for (const note of pending) {
    try {
      const emb = await generateEmbedding(note.text);
      db.prepare(
        "UPDATE notes SET embedding = ?, etere_indexed = 1 WHERE id = ?",
      ).run(JSON.stringify(emb.values), note.id);
      await new Promise((r) => setTimeout(r, 80));
    } catch (err) {
      console.error(`[Aggregator] Failed to embed note ${note.id}:`, err);
    }
  }

  const planets = db
    .prepare("SELECT id, name FROM planets WHERE confirmed = 1")
    .all() as { id: string; name: string }[];

  for (const planet of planets) {
    const notes = db
      .prepare("SELECT id, text FROM notes WHERE planet_id = ?")
      .all(planet.id) as { id: string; text: string }[];

    if (notes.length < 5) continue;

    try {
      const clusters = await clusterNotes(notes);
      const highCoherenceClusters = clusters.filter(
        (c) => c.coherence_score > 0.75,
      );
      if (highCoherenceClusters.length >= 2 && notes.length >= 15) {
        const existing = db
          .prepare(
            "SELECT id FROM planet_split_proposals WHERE planet_id = ? AND status = 'pending'",
          )
          .get(planet.id);
        if (!existing) {
          db.prepare(
            `
            INSERT INTO planet_split_proposals (id, planet_id, cluster_a, cluster_b, status)
            VALUES (?, ?, ?, ?, 'pending')
          `,
          ).run(
            randomUUID(),
            planet.id,
            JSON.stringify({
              name: highCoherenceClusters[0].theme,
              note_ids: highCoherenceClusters[0].note_ids,
              theme: highCoherenceClusters[0].theme,
            }),
            JSON.stringify({
              name: highCoherenceClusters[1].theme,
              note_ids: highCoherenceClusters[1].note_ids,
              theme: highCoherenceClusters[1].theme,
            }),
          );
          console.log(
            `[Aggregator] Split proposal created for planet ${planet.name}`,
          );
        }
      }
    } catch (err) {
      console.error(`[Aggregator] Clustering failed for ${planet.name}:`, err);
    }
  }

  if (planets.length >= 2) {
    for (let i = 0; i < planets.length - 1; i++) {
      for (let j = i + 1; j < planets.length; j++) {
        const existing = db
          .prepare(
            `SELECT id FROM planet_merge_proposals
            WHERE (planet_a_id = ? AND planet_b_id = ?) OR (planet_a_id = ? AND planet_b_id = ?)
            AND status = 'pending'`,
          )
          .get(planets[i].id, planets[j].id, planets[j].id, planets[i].id);
        if (existing) continue;

        const notesA = db
          .prepare("SELECT text FROM notes WHERE planet_id = ? LIMIT 10")
          .all(planets[i].id) as { text: string }[];
        const notesB = db
          .prepare("SELECT text FROM notes WHERE planet_id = ? LIMIT 10")
          .all(planets[j].id) as { text: string }[];
        if (notesA.length < 3 || notesB.length < 3) continue;

        try {
          const result = await detectMergeCandidate(
            {
              id: planets[i].id,
              name: planets[i].name,
              notes: notesA.map((n) => n.text),
            },
            {
              id: planets[j].id,
              name: planets[j].name,
              notes: notesB.map((n) => n.text),
            },
          );
          if (
            result.should_merge &&
            result.similarity >= INTER_PLANET_SIMILARITY_THRESHOLD
          ) {
            db.prepare(
              `INSERT INTO planet_merge_proposals (id, planet_a_id, planet_b_id, similarity_score) VALUES (?, ?, ?, ?)`,
            ).run(
              randomUUID(),
              planets[i].id,
              planets[j].id,
              result.similarity,
            );
            console.log(
              `[Aggregator] Merge proposal: ${planets[i].name} + ${planets[j].name} (${Math.round(result.similarity * 100)}%)`,
            );
          }
          await new Promise((r) => setTimeout(r, 200));
        } catch (err) {
          console.error(`[Aggregator] Merge check failed:`, err);
        }
      }
    }
  }

  // 5. Riassegna note tra pianeti: se una nota è più vicina semanticamente a un altro pianeta, spostala
  const allIndexed = db
    .prepare(
      `SELECT n.id, n.planet_id, n.embedding FROM notes n
       WHERE n.planet_id IS NOT NULL AND n.embedding IS NOT NULL`,
    )
    .all() as { id: string; planet_id: string; embedding: string }[];

  if (allIndexed.length > 0) {
    const planetCentroids = new Map<string, number[]>();
    for (const planet of planets) {
      const localNotes = allIndexed.filter((n) => n.planet_id === planet.id);
      if (localNotes.length < 2) continue;
      const dims = JSON.parse(localNotes[0].embedding as string) as number[];
      const sum = new Array(dims.length).fill(0);
      for (const n of localNotes) {
        const emb = JSON.parse(n.embedding as string) as number[];
        for (let i = 0; i < emb.length; i++) sum[i] += emb[i];
      }
      planetCentroids.set(
        planet.id,
        sum.map((v) => v / localNotes.length),
      );
    }

    if (planetCentroids.size > 0) {
      for (const note of allIndexed) {
        const noteEmb = JSON.parse(note.embedding) as number[];
        let bestPlanet = note.planet_id;
        let bestSim = -1;

        for (const [pid, centroid] of planetCentroids) {
          const sim = cosineSimilarity(noteEmb, centroid);
          if (sim > bestSim) {
            bestSim = sim;
            bestPlanet = pid;
          }
        }

        if (bestPlanet !== note.planet_id && bestSim > 0.5) {
          db.prepare("UPDATE notes SET planet_id = ? WHERE id = ?").run(
            bestPlanet,
            note.id,
          );
          console.log(
            `[Aggregator] Reassigned note ${note.id} → planet ${bestPlanet}`,
          );
        }
      }
    }
  }

  // 6. Riassegna note in attesa (planet_id = NULL) al pianeta più simile
  const pendingNotes = db
    .prepare(`SELECT id, text FROM notes WHERE planet_id IS NULL LIMIT 50`)
    .all() as { id: string; text: string }[];

  if (pendingNotes.length > 0 && planetCentroids.size > 0) {
    for (const pn of pendingNotes) {
      const emb = await generateEmbedding(pn.text);
      let bestPlanet: string | null = null;
      let bestSim = -1;

      for (const [pid, centroid] of planetCentroids) {
        const sim = cosineSimilarity(emb.values, centroid);
        if (sim > 0.5 && sim > bestSim) {
          bestSim = sim;
          bestPlanet = pid;
        }
      }

      if (bestPlanet) {
        const noteEmb = JSON.stringify(emb.values);
        db.prepare(
          "UPDATE notes SET planet_id = ?, embedding = ?, etere_indexed = 1 WHERE id = ?",
        ).run(bestPlanet, noteEmb, pn.id);
        console.log(
          `[Aggregator] Assigned pending note ${pn.id} → planet ${bestPlanet}`,
        );
      }
    }
  }

  db.prepare(
    `UPDATE semantic_engine_state SET last_aggregation_at = datetime('now'), pending_note_count = 0 WHERE id = 1`,
  ).run();
  console.log("[Aggregator] Done.");
}
