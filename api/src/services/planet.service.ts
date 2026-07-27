import { randomUUID } from "crypto";
import { getDb } from "../db/client.js";
import type { Planet, PlanetStage } from "../types.js";
import { STAGE_THRESHOLDS } from "../types.js";
import { getEvolutionQueue } from "../queues/queue.client.js";

function rowToPlanet(row: Record<string, unknown>): Planet {
  return {
    ...(row as Omit<
      Planet,
      "color_palette" | "genome" | "stage_sprites" | "confirmed"
    >),
    mass: (row.note_count as number) ?? (row.mass as number) ?? 0,
    color_palette: row.color_palette
      ? JSON.parse(row.color_palette as string)
      : null,
    genome: row.genome ? JSON.parse(row.genome as string) : null,
    stage_sprites: JSON.parse((row.stage_sprites as string) ?? "{}"),
    confirmed: Boolean(row.confirmed),
  } as Planet;
}

export function createPlanet(name: string, confirmed = false): Planet {
  const db = getDb();
  const id = randomUUID();
  db.prepare(
    `
    INSERT INTO planets (id, name, stage, orbital_distance, mass, confirmed)
    VALUES (?, ?, 'NEBULOSA', 1.0, 0, ?)
  `,
  ).run(id, name, confirmed ? 1 : 0);
  return getPlanetById(id)!;
}

export function getPlanetById(id: string): Planet | null {
  const row = getDb()
    .prepare(
      `SELECT p.*, COALESCE((SELECT COUNT(*) FROM notes WHERE planet_id = p.id), 0) as mass
       FROM planets p WHERE p.id = ?`,
    )
    .get(id);
  return row ? rowToPlanet(row as Record<string, unknown>) : null;
}

export function getAllPlanets(confirmedOnly = true): Planet[] {
  const baseSql = `
    SELECT p.*, COALESCE(COUNT(n.id), 0) as note_count
    FROM planets p
    LEFT JOIN notes n ON n.planet_id = p.id
  `;
  const whereClause = confirmedOnly ? "WHERE p.confirmed = 1" : "";
  const sql = `${baseSql} ${whereClause} GROUP BY p.id ORDER BY p.orbital_distance ASC`;
  return getDb()
    .prepare(sql)
    .all()
    .map((r) => rowToPlanet(r as Record<string, unknown>));
}

export function checkEvolution(planet: Planet): Planet {
  const db = getDb();
  const stages = Object.entries(STAGE_THRESHOLDS) as [PlanetStage, number][];
  let newStage = planet.stage;

  for (const [stage, threshold] of [...stages].reverse()) {
    if (planet.mass >= threshold) {
      newStage = stage;
      break;
    }
  }

  if (newStage === planet.stage) return planet;

  db.prepare(
    `UPDATE planets SET stage = ?, updated_at = datetime('now') WHERE id = ?`,
  ).run(newStage, planet.id);
  return { ...planet, stage: newStage };
}

export function updateOrbitalDistance(planet: Planet): Planet {
  if (!planet.last_note_at) return planet;
  const db = getDb();

  const daysSince =
    (Date.now() - new Date(planet.last_note_at).getTime()) /
    (1000 * 60 * 60 * 24);
  const distance = Math.min(1, daysSince / 30);

  db.prepare(
    `UPDATE planets SET orbital_distance = ?, updated_at = datetime('now') WHERE id = ?`,
  ).run(distance, planet.id);
  return { ...planet, orbital_distance: distance };
}

export function incrementPlanetMass(planetId: string, amount = 1): void {
  const db = getDb();
  db.prepare(
    `
    UPDATE planets
    SET mass = mass + ?,
        last_note_at = datetime('now'),
        orbital_distance = 0,
        updated_at = datetime('now')
    WHERE id = ?
  `,
  ).run(amount, planetId);
}

export function findBestPlanetMatch(
  hint: string,
  planets: Planet[],
): Planet | null {
  if (planets.length === 0) return null;
  const lower = hint.toLowerCase();
  return (
    planets.find((p) => p.name.toLowerCase().includes(lower)) ?? planets[0]
  );
}

export function confirmPlanet(planetId: string): void {
  getDb()
    .prepare(
      `UPDATE planets SET confirmed = 1, updated_at = datetime('now') WHERE id = ?`,
    )
    .run(planetId);
}

export function deletePlanet(planetId: string): void {
  const db = getDb();
  db.pragma("foreign_keys = OFF");
  try {
    const del = db.transaction(() => {
      // Clean vector tables first
      const noteVecRowids = db
        .prepare(
          "SELECT vec_rowid FROM notes WHERE planet_id = ? AND vec_rowid IS NOT NULL",
        )
        .all(planetId) as { vec_rowid: number }[];
      const intentVecRowids = db
        .prepare(
          "SELECT vec_rowid FROM intents WHERE planet_id = ? AND vec_rowid IS NOT NULL",
        )
        .all(planetId) as { vec_rowid: number }[];
      const delNotesVec = db.prepare("DELETE FROM notes_vec WHERE rowid = ?");
      for (const r of noteVecRowids) delNotesVec.run(r.vec_rowid);
      const delIntentsVec = db.prepare(
        "DELETE FROM intents_vec WHERE rowid = ?",
      );
      for (const r of intentVecRowids) delIntentsVec.run(r.vec_rowid);

      db.prepare("DELETE FROM notes WHERE planet_id = ?").run(planetId);
      db.prepare("DELETE FROM intents WHERE planet_id = ?").run(planetId);
      db.prepare("DELETE FROM captures WHERE planet_id = ?").run(planetId);
      db.prepare("DELETE FROM porta_oggi_history WHERE planet_id = ?").run(
        planetId,
      );
      db.prepare("DELETE FROM energy_events WHERE planet_id = ?").run(planetId);
      db.prepare(
        "DELETE FROM planet_merge_proposals WHERE planet_a_id = ? OR planet_b_id = ?",
      ).run(planetId, planetId);
      db.prepare("DELETE FROM planet_split_proposals WHERE planet_id = ?").run(
        planetId,
      );
      db.prepare("DELETE FROM planets WHERE id = ?").run(planetId);
    });
    del();
  } finally {
    db.pragma("foreign_keys = ON");
  }
}

export function moveNote(noteId: string, targetPlanetId: string): void {
  getDb()
    .prepare("UPDATE notes SET planet_id = ? WHERE id = ?")
    .run(targetPlanetId, noteId);
}

export function updateNote(noteId: string, text: string): void {
  getDb().prepare("UPDATE notes SET text = ? WHERE id = ?").run(text, noteId);
}

export function deleteNote(noteId: string): void {
  const db = getDb();
  const note = db
    .prepare("SELECT vec_rowid FROM notes WHERE id = ?")
    .get(noteId) as { vec_rowid: number | null } | undefined;
  if (note?.vec_rowid) {
    db.prepare("DELETE FROM notes_vec WHERE rowid = ?").run(note.vec_rowid);
  }
  db.prepare("UPDATE captures SET note_id = NULL WHERE note_id = ?").run(
    noteId,
  );
  db.prepare("DELETE FROM notes WHERE id = ?").run(noteId);
}

export async function checkAndQueueEvolution(planet: Planet): Promise<Planet> {
  const evolved = checkEvolution(planet);
  if (evolved.stage !== planet.stage) {
    await getEvolutionQueue().add(
      "evolve",
      {
        planet_id: planet.id,
        from_stage: planet.stage,
        to_stage: evolved.stage,
        trigger: "note_threshold",
      },
      { attempts: 3, backoff: { type: "exponential", delay: 5000 } },
    );
  }
  return evolved;
}
