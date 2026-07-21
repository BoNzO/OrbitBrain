import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { initDb, getDb, closeDb } from "../src/db/client.js";
import {
  portaOggi,
  shouldAutoSurfacePlanet,
} from "../src/services/surface.service.js";
import { createPlanet } from "../src/services/planet.service.js";
import { randomUUID } from "crypto";

describe("portaOggi", () => {
  beforeEach(() => initDb(":memory:"));
  afterEach(() => closeDb());

  it("injects planet intent into today surface slot", () => {
    const db = getDb();
    const planet = createPlanet("Mordax");

    const intentId = randomUUID();
    db.prepare(
      `INSERT INTO intents (id, planet_id, text, urgency) VALUES (?, ?, ?, ?)`,
    ).run(intentId, planet.id, "Task importante", "settimana");

    const surfaceId = randomUUID();
    const today = new Date().toISOString().split("T")[0];
    db.prepare(
      `INSERT INTO daily_surfaces (id, date, slots) VALUES (?, ?, ?)`,
    ).run(surfaceId, today, JSON.stringify([]));

    portaOggi(planet.id);

    const surface = db
      .prepare("SELECT slots FROM daily_surfaces WHERE date = ?")
      .get(today) as { slots: string };

    const slots = JSON.parse(surface.slots);
    expect(slots.length).toBeGreaterThan(0);
    expect(slots[0].planet_id).toBe(planet.id);
    expect(slots[0].layer).toBe("oggi");
  });

  it("tracks override count for auto-surface learning", () => {
    const db = getDb();
    const planet = createPlanet("Test");
    const intentId = randomUUID();
    db.prepare(
      `INSERT INTO intents (id, planet_id, text, urgency) VALUES (?, ?, ?, ?)`,
    ).run(intentId, planet.id, "Override test", "settimana");
    portaOggi(planet.id);

    const overrides = db
      .prepare(
        `SELECT COUNT(*) as n FROM porta_oggi_history WHERE planet_id = ?`,
      )
      .get(planet.id) as { n: number };

    expect(overrides.n).toBe(1);
  });

  it("auto-surfaces after 3 overrides in 7 days", () => {
    const db = getDb();
    const planet = createPlanet("AutoTest");
    const intentId = randomUUID();
    db.prepare(
      `INSERT INTO intents (id, planet_id, text, urgency) VALUES (?, ?, ?, ?)`,
    ).run(intentId, planet.id, "Task", "settimana");

    for (let i = 0; i < 3; i++) portaOggi(planet.id);

    expect(shouldAutoSurfacePlanet(planet.id)).toBe(true);
  });
});
