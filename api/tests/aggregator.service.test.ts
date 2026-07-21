import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { initDb, getDb, closeDb } from "../src/db/client.js";
import {
  runAggregation,
  getPendingNoteCount,
} from "../src/services/aggregator.service.js";
import { randomUUID } from "crypto";

vi.mock("../src/agents/embedding.agent.js", () => ({
  generateEmbedding: vi.fn().mockResolvedValue({
    values: Array(1536).fill(0.1),
    model: "test",
    dimensions: 1536,
  }),
  cosineSimilarity: vi.fn().mockReturnValue(0.8),
  topKSimilar: vi.fn().mockImplementation((q, candidates, k) =>
    candidates.slice(0, k).map((c: unknown) => ({
      ...(c as object),
      similarity: 0.8,
    })),
  ),
}));

vi.mock("../src/agents/clustering.agent.js", () => ({
  clusterNotes: vi.fn().mockResolvedValue([
    {
      cluster_id: "c1",
      theme: "lavoro",
      note_ids: [],
      representative_notes: ["test"],
      coherence_score: 0.8,
    },
  ]),
  detectMergeCandidate: vi
    .fn()
    .mockResolvedValue({ should_merge: false, reason: "ok", similarity: 0.3 }),
}));

describe("AggregatorService", () => {
  beforeEach(() => initDb(":memory:"));
  afterEach(() => closeDb());

  it("counts pending (unindexed) notes", () => {
    const db = getDb();
    const planetId = randomUUID();
    db.prepare("INSERT INTO planets (id, name) VALUES (?, ?)").run(
      planetId,
      "Test",
    );
    db.prepare(
      "INSERT INTO notes (id, planet_id, text, source) VALUES (?, ?, ?, ?)",
    ).run(randomUUID(), planetId, "nota non indicizzata", "capture");
    expect(getPendingNoteCount()).toBeGreaterThan(0);
  });

  it("runs aggregation without errors", async () => {
    const db = getDb();
    const pid = randomUUID();
    db.prepare(
      "INSERT INTO planets (id, name, confirmed) VALUES (?, ?, 1)",
    ).run(pid, "Test");
    for (let i = 0; i < 5; i++) {
      db.prepare(
        "INSERT INTO notes (id, planet_id, text, source) VALUES (?, ?, ?, ?)",
      ).run(randomUUID(), pid, `nota ${i}`, "capture");
    }
    await expect(runAggregation()).resolves.not.toThrow();
  });
});
