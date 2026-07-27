import { randomUUID } from "crypto";
import { getDb } from "../db/client.js";
import type { DailySurface, SurfaceSlot, SurfaceLayer } from "../types.js";

function today(): string {
  return new Date().toISOString().split("T")[0];
}

export function getTodaySurface(): DailySurface | null {
  const row = getDb()
    .prepare("SELECT * FROM daily_surfaces WHERE date = ?")
    .get(today());
  if (!row) return null;
  const r = row as Record<string, unknown>;
  return { ...r, slots: JSON.parse(r.slots as string) } as DailySurface;
}

export async function generateDailySurface(): Promise<DailySurface> {
  const existing = getTodaySurface();
  if (existing) return existing;

  const db = getDb();
  const now = new Date().toISOString();
  const todayDate = today();
  const slots: SurfaceSlot[] = [];

  const oggiIntents = db
    .prepare(
      `SELECT i.*, p.id as pid FROM intents i JOIN planets p ON i.planet_id = p.id
    WHERE i.status = 'open' AND i.urgency = 'oggi'
      AND (i.snooze_until IS NULL OR i.snooze_until < ?) AND p.confirmed = 1
    ORDER BY i.created_at ASC LIMIT 3`,
    )
    .all(now) as Array<{ id: string; text: string; pid: string }>;

  for (const i of oggiIntents) {
    slots.push({
      layer: "oggi",
      planet_id: i.pid,
      type: "intent",
      content: i.text,
      intent_id: i.id,
      reasoning: "Intent urgente per oggi",
    });
  }

  const settimanaIntents = db
    .prepare(
      `SELECT i.*, p.id as pid FROM intents i JOIN planets p ON i.planet_id = p.id
    WHERE i.status = 'open' AND i.urgency = 'settimana'
      AND (i.snooze_until IS NULL OR i.snooze_until < ?) AND p.confirmed = 1
    ORDER BY i.created_at ASC LIMIT 3`,
    )
    .all(now) as Array<{ id: string; text: string; pid: string }>;

  for (const i of settimanaIntents) {
    slots.push({
      layer: "settimana",
      planet_id: i.pid,
      type: "intent",
      content: i.text,
      intent_id: i.id,
      reasoning: "Da completare questa settimana",
    });
  }

  const menteItems = db
    .prepare(
      `SELECT i.*, p.id as pid, p.orbital_distance
    FROM intents i JOIN planets p ON i.planet_id = p.id
    WHERE i.status = 'open' AND (i.urgency = 'indefinito' OR p.orbital_distance > 0.5)
      AND (i.snooze_until IS NULL OR i.snooze_until < ?) AND p.confirmed = 1
    ORDER BY p.orbital_distance DESC LIMIT 3`,
    )
    .all(now) as Array<{
    id: string;
    text: string;
    pid: string;
    orbital_distance: number;
  }>;

  for (const item of menteItems) {
    slots.push({
      layer: "mente",
      planet_id: item.pid,
      type: "intent",
      content: item.text,
      intent_id: item.id,
      reasoning:
        item.orbital_distance > 0.5
          ? "Questo pianeta è in deriva — tienilo a mente"
          : "Intent senza scadenza",
    });
  }

  const hiddenCount = (
    db
      .prepare(
        `SELECT COUNT(*) as n FROM intents i
    JOIN planets p ON i.planet_id = p.id
    WHERE i.status = 'open' AND p.confirmed = 1
      AND (i.snooze_until IS NULL OR i.snooze_until < ?)`,
      )
      .get(now) as { n: number }
  ).n;

  const surfaceId = randomUUID();
  const surface: DailySurface = {
    id: surfaceId,
    date: todayDate,
    slots,
    feedback: null,
    generated_at: now,
  };
  db.prepare(
    `INSERT OR IGNORE INTO daily_surfaces (id, date, slots, generated_at) VALUES (?, ?, ?, ?)`,
  ).run(surfaceId, todayDate, JSON.stringify(slots), now);

  // If the INSERT was ignored (race: another request created the surface), fetch the existing one
  const result = getTodaySurface() ?? surface;

  return {
    ...result,
    _protectedCount: Math.max(0, hiddenCount - slots.length),
  };
}

export function snoozeIntent(intentId: string): void {
  const snoozeUntil = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  getDb()
    .prepare("UPDATE intents SET snooze_until = ? WHERE id = ?")
    .run(snoozeUntil, intentId);
}

export function completeIntent(intentId: string): void {
  getDb()
    .prepare(
      `UPDATE intents SET status = 'done', completed_at = datetime('now') WHERE id = ?`,
    )
    .run(intentId);
}

export function portaOggi(planetId: string): boolean {
  const db = getDb();

  const todayDate = today();
  let surface = db
    .prepare("SELECT * FROM daily_surfaces WHERE date = ?")
    .get(todayDate) as { id: string; slots: string } | null;
  if (!surface) {
    const sid = randomUUID();
    db.prepare(
      `INSERT INTO daily_surfaces (id, date, slots) VALUES (?, ?, '[]')`,
    ).run(sid, todayDate);
    surface = { id: sid, slots: "[]" };
  }

  const intent = db
    .prepare(
      `SELECT * FROM intents WHERE planet_id = ? AND status = 'open'
      AND (snooze_until IS NULL OR snooze_until < datetime('now'))
    ORDER BY CASE urgency WHEN 'oggi' THEN 0 WHEN 'settimana' THEN 1 ELSE 2 END, created_at ASC
    LIMIT 1`,
    )
    .get(planetId) as { id: string; text: string } | null;

  const slots: SurfaceSlot[] = JSON.parse(surface.slots);
  const filtered = slots.filter(
    (s) => !(s.planet_id === planetId && s.layer === "oggi"),
  );

  if (intent) {
    const newSlot: SurfaceSlot = {
      layer: "oggi",
      planet_id: planetId,
      type: "intent",
      content: intent.text,
      intent_id: intent.id,
      reasoning: "Portato manualmente.",
      manual_override: true,
    };
    filtered.push(newSlot);
  } else {
    if (!filtered.some((s) => s.planet_id === planetId)) {
      filtered.push({
        layer: "mente",
        planet_id: planetId,
        type: "note",
        content:
          "Non ci sono ancora intents in questo pianeta — creane uno per iniziare.",
        reasoning: "Nessun intent attivo al momento del porta-oggi",
      });
    }
    const updated = filtered.slice(0, 9);
    db.prepare("UPDATE daily_surfaces SET slots = ? WHERE id = ?").run(
      JSON.stringify(updated),
      surface.id,
    );
    return false;
  }

  const updated = filtered.slice(0, 9);

  db.prepare("UPDATE daily_surfaces SET slots = ? WHERE id = ?").run(
    JSON.stringify(updated),
    surface.id,
  );
  db.prepare(
    "INSERT INTO porta_oggi_history (id, planet_id) VALUES (?, ?)",
  ).run(randomUUID(), planetId);
  return true;
}

export function shouldAutoSurfacePlanet(planetId: string): boolean {
  const db = getDb();
  const sevenDaysAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000,
  ).toISOString();

  const recentOverrides = db
    .prepare(
      `SELECT COUNT(*) as n FROM porta_oggi_history
    WHERE planet_id = ? AND created_at >= ?`,
    )
    .get(planetId, sevenDaysAgo) as { n: number };

  return recentOverrides.n >= 3;
}
