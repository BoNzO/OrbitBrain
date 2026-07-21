import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { initDb, getDb, closeDb } from "../src/db/client.js";
import {
  getMergeProposals,
  acceptMerge,
  getSplitProposals,
} from "../src/services/planet-manager.service.js";
import { randomUUID } from "crypto";

describe("PlanetManagerService", () => {
  beforeEach(() => initDb(":memory:"));
  afterEach(() => closeDb());

  it("returns pending merge proposals", () => {
    const db = getDb();
    const p1 = randomUUID();
    const p2 = randomUUID();
    db.prepare(
      "INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)",
    ).run(p1, "A");
    db.prepare(
      "INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)",
    ).run(p2, "B");
    db.prepare(
      "INSERT INTO planet_merge_proposals (id, planet_a_id, planet_b_id, similarity_score) VALUES (?, ?, ?, ?)",
    ).run(randomUUID(), p1, p2, 0.85);
    const proposals = getMergeProposals();
    expect(proposals).toHaveLength(1);
    expect(proposals[0].similarity_score).toBe(0.85);
  });

  it("merges two planets on accept", () => {
    const db = getDb();
    const p1 = randomUUID();
    const p2 = randomUUID();
    const propId = randomUUID();
    db.prepare(
      "INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)",
    ).run(p1, "PlanetA");
    db.prepare(
      "INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)",
    ).run(p2, "PlanetB");
    db.prepare(
      "INSERT INTO notes (id, planet_id, text, source) VALUES (?, ?, ?, ?)",
    ).run(randomUUID(), p2, "nota da B", "capture");
    db.prepare(
      "INSERT INTO planet_merge_proposals (id, planet_a_id, planet_b_id, similarity_score) VALUES (?, ?, ?, ?)",
    ).run(propId, p1, p2, 0.85);
    acceptMerge(propId);
    const noteMoved = db
      .prepare("SELECT planet_id FROM notes WHERE text = ?")
      .get("nota da B") as { planet_id: string };
    expect(noteMoved.planet_id).toBe(p1);
    const p2After = db
      .prepare("SELECT confirmed FROM planets WHERE id = ?")
      .get(p2) as { confirmed: number };
    expect(p2After.confirmed).toBe(0);
  });
});
