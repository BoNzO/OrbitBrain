import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { initDb, closeDb } from "../src/db/client.js";
import { capturesRoutes } from "../src/routes/captures.js";
import { planetsRoutes } from "../src/routes/planets.js";
import { surfaceRoutes } from "../src/routes/surface.js";
import { importRoutes } from "../src/routes/import.js";
import * as agent from "../src/agents/interpretation.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: vi.fn(function () {
    return {
      chat: { completions: { create: mockCreate } },
      embeddings: { create: vi.fn() },
    };
  }),
}));
vi.mock("../src/agents/embedding.agent.js", () => ({
  generateEmbedding: vi
    .fn()
    .mockResolvedValue({
      values: Array(1536).fill(0.1),
      model: "test",
      dimensions: 1536,
    }),
  cosineSimilarity: vi.fn().mockReturnValue(0.8),
}));
vi.mock("../src/agents/interpretation.agent.js");

describe("MIRROR v3 Integration", () => {
  let app: ReturnType<typeof Fastify>;

  beforeAll(async () => {
    initDb(":memory:");
    app = Fastify();
    await app.register(cors, { origin: true });
    await app.register(capturesRoutes);
    await app.register(planetsRoutes);
    await app.register(surfaceRoutes);
    await app.register(importRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    closeDb();
  });

  it("capture → planet → surface loop", async () => {
    vi.mocked(agent.interpretCapture).mockResolvedValue({
      type: "intent",
      content: "Chiamare il dentista",
      urgency: "oggi",
      planet_hint: "salute",
      needs_clarification: false,
    });

    const captureRes = await app.inject({
      method: "POST",
      url: "/captures",
      body: { rawText: "devo chiamare il dentista", source: "text" },
    });
    expect(captureRes.statusCode).toBe(201);

    const planetsRes = await app.inject({ method: "GET", url: "/planets" });
    expect(planetsRes.json().length).toBeGreaterThan(0);

    const surfaceRes = await app.inject({
      method: "GET",
      url: "/surface/today",
    });
    expect(surfaceRes.statusCode).toBe(200);
    expect(surfaceRes.json().slots.length).toBeLessThanOrEqual(9);
  });

  it("import notes → proposed planets", async () => {
    const enex = `<?xml version="1.0"?>
<en-export>
  <note><title>Progetto lavoro</title>
  <content><![CDATA[<?xml version="1.0"?><en-note><p>Roadmap Q3</p></en-note>]]></content>
  <created>20240315T143022Z</created></note>
</en-export>`;

    const importRes = await app.inject({
      method: "POST",
      url: "/import",
      body: { content: enex, source: "apple_notes_enex" },
    });
    expect(importRes.statusCode).toBe(202);
    expect(importRes.json().total_notes).toBe(1);
  });
});
