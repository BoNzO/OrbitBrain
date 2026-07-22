import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { initDb, closeDb } from "../src/db/client.js";
import { processCapture } from "../src/services/capture.service.js";
import * as agent from "../src/agents/interpretation.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: vi.fn(function () {
    return {
      chat: { completions: { create: mockCreate } },
      embeddings: {
        create: vi
          .fn()
          .mockResolvedValue({ data: [{ embedding: Array(1536).fill(0.1) }] }),
      },
    };
  }),
}));
vi.mock("../src/agents/interpretation.agent.js");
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

describe("CaptureService", () => {
  beforeEach(() => initDb(":memory:"));
  afterEach(() => closeDb());

  it("saves capture and creates note on existing planet", async () => {
    vi.mocked(agent.interpretCapture).mockResolvedValue({
      type: "context",
      content: "Info importante",
      planet_hint: "lavoro",
      needs_clarification: false,
    });
    const result = await processCapture({
      rawText: "info lavoro",
      source: "text",
    });
    expect(result.capture.id).toBeDefined();
    expect(result.needsClarification).toBe(false);
  });

  it("returns clarification when needed", async () => {
    vi.mocked(agent.interpretCapture).mockResolvedValue({
      type: "ambiguous",
      content: "",
      needs_clarification: true,
      clarification_question: "Da fare o da ricordare?",
    });
    const result = await processCapture({
      rawText: "quella cosa",
      source: "text",
    });
    expect(result.needsClarification).toBe(true);
    expect(result.clarificationQuestion).toBeDefined();
  });
});
