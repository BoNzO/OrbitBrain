import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { initDb, closeDb, getDb } from "../src/db/client.js";
import {
  createPlanet,
  getAllPlanets,
  getPlanetById,
  checkEvolution,
  updateOrbitalDistance,
} from "../src/services/planet.service.js";

describe("PlanetService", () => {
  beforeEach(() => initDb(":memory:"));
  afterEach(() => closeDb());

  it("creates a planet in NEBULOSA stage", () => {
    const p = createPlanet("Musica");
    expect(p.stage).toBe("NEBULOSA");
    expect(p.confirmed).toBe(false);
  });

  it("evolves to PROTO_PIANETA at 3 notes", () => {
    const p = createPlanet("Test");
    const evolved = checkEvolution({ ...p, mass: 3 });
    expect(evolved.stage).toBe("PROTO_PIANETA");
  });

  it("updates orbital distance based on last note date", () => {
    const p = createPlanet("Test");
    const daysAgo5 = new Date(
      Date.now() - 5 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const updated = updateOrbitalDistance({ ...p, last_note_at: daysAgo5 });
    expect(updated.orbital_distance).toBeGreaterThan(0);
    expect(updated.orbital_distance).toBeLessThan(0.3);
  });

  it("confirms a proposed planet", () => {
    const db = getDb();
    const p = createPlanet("Proposto");
    db.prepare("UPDATE planets SET confirmed = 1 WHERE id = ?").run(p.id);
    const confirmed = getPlanetById(p.id);
    expect(confirmed?.confirmed).toBe(true);
  });
});
