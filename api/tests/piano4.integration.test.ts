import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { initDb, closeDb } from "../src/db/client.js";
import { capturesRoutes } from "../src/routes/captures.js";
import { planetsRoutes } from "../src/routes/planets.js";
import { semanticEngineRoutes } from "../src/routes/semantic-engine.js";
import * as interpretationAgent from "../src/agents/interpretation.agent.js";
import * as embeddingAgent from "../src/agents/embedding.agent.js";
import * as clusteringAgent from "../src/agents/clustering.agent.js";
import * as reasoningAgent from "../src/agents/reasoning.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: vi.fn(function () {
    return { chat: { completions: { create: mockCreate } } };
  }),
}));

vi.mock("../src/agents/interpretation.agent.js");
vi.mock("../src/agents/embedding.agent.js", () => ({
  generateEmbedding: vi.fn().mockResolvedValue({
    values: Array(1536).fill(0.1),
    model: "test",
    dimensions: 1536,
  }),
  cosineSimilarity: vi.fn().mockReturnValue(0.75),
  topKSimilar: vi.fn().mockImplementation((q, c, k) =>
    c.slice(0, k).map((x: unknown) => ({
      ...(x as object),
      similarity: 0.75,
    })),
  ),
}));
vi.mock("../src/agents/clustering.agent.js", () => ({
  clusterNotes: vi.fn().mockResolvedValue([]),
  detectMergeCandidate: vi
    .fn()
    .mockResolvedValue({ should_merge: false, reason: "ok", similarity: 0.3 }),
  detectSplitCandidate: vi
    .fn()
    .mockResolvedValue({ should_split: false, reason: "ok" }),
}));
vi.mock("../src/agents/reasoning.agent.js", () => ({
  generateInsights: vi.fn().mockResolvedValue([
    {
      type: "connection",
      title: "Test insight",
      body: "Hai trovato una connessione",
      planet_ids: [],
      surface_layer: "mente",
    },
  ]),
}));

describe("Piano 4 v3 Integration", () => {
  let app: ReturnType<typeof Fastify>;

  beforeAll(async () => {
    initDb(":memory:");
    app = Fastify();
    await app.register(cors, { origin: true });
    await app.register(capturesRoutes);
    await app.register(planetsRoutes);
    await app.register(semanticEngineRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    closeDb();
  });

  it("engine status returns correct shape", async () => {
    const res = await app.inject({ method: "GET", url: "/engine/status" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.is_running).toBe(false);
    expect(body).toHaveProperty("last_aggregation_at");
  });

  it("generates and retrieves insights", async () => {
    vi.mocked(interpretationAgent.interpretCapture).mockResolvedValue({
      type: "context",
      content: "Nota test",
      planet_hint: "test",
      needs_clarification: false,
    });

    await app.inject({
      method: "POST",
      url: "/captures",
      body: { rawText: "pensiero filosofico", source: "text" },
    });

    const engineRes = await app.inject({
      method: "POST",
      url: "/engine/run",
    });
    expect(engineRes.statusCode).toBe(200);

    await new Promise((r) => setTimeout(r, 100));

    const insightsRes = await app.inject({ method: "GET", url: "/insights" });
    expect(insightsRes.statusCode).toBe(200);
  });

  it("merge proposals endpoint works", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/planets/proposals/merge",
    });
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.json())).toBe(true);
  });
});
