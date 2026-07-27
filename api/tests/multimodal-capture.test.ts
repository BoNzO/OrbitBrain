import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import Fastify from "fastify";
import { initDb, closeDb } from "../src/db/client.js";
import { capturesRoutes } from "../src/routes/captures.js";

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
  generateEmbedding: vi.fn().mockResolvedValue({
    values: Array(1536).fill(0.1),
    model: "test",
    dimensions: 1536,
  }),
  cosineSimilarity: vi.fn().mockReturnValue(0.8),
}));

vi.mock("../src/agents/interpretation.agent.js", () => ({
  interpretCapture: vi.fn().mockResolvedValue({
    type: "context",
    content: "Lista della spesa",
    planet_hint: "quotidiano",
    needs_clarification: false,
  }),
}));

vi.mock("../src/agents/multimodal.agent.js", () => ({
  analyzeImage: vi.fn().mockResolvedValue({
    has_structured_content: true,
    content_type: "photo",
    description: "Foto della lista della spesa con latte, pane e pasta",
    extracted_text: "",
    intent_hint: "",
    planet_hint: "quotidiano",
    confidence: 0.92,
  }),
  analyzeUrl: vi.fn().mockResolvedValue({
    has_structured_content: true,
    content_type: "article",
    extracted_text: "Articolo sulla produttività",
    intent_hint: "leggere dopo",
    planet_hint: "studio",
    confidence: 0.88,
    source_url: "https://example.com",
  }),
  isStructuredContent: vi.fn().mockReturnValue(true),
}));

describe("Multimodal Capture Routes", () => {
  let app: ReturnType<typeof Fastify>;

  beforeAll(async () => {
    initDb(":memory:");
    app = Fastify();
    await app.register(capturesRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    closeDb();
  });

  it("should handle image capture", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/captures/image",
      body: {
        imageBase64: Buffer.from("fake").toString("base64"),
        mimeType: "image/jpeg",
        source: "screenshot",
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.skipped).toBeFalsy();
  });

  it("should skip images with no analysis", async () => {
    const { analyzeImage } = await import("../src/agents/multimodal.agent.js");
    vi.mocked(analyzeImage).mockResolvedValueOnce({
      has_structured_content: false,
      content_type: "other",
      screenshot_type: null,
      title_hint: null,
      description: "",
      extracted_text: "",
      intent_hint: "",
      planet_hint: "",
      key_data: { date: null, amount: null, people: [], location: null },
      confidence: 0,
    });
    const res = await app.inject({
      method: "POST",
      url: "/captures/image",
      body: {
        imageBase64: Buffer.from("photo").toString("base64"),
        mimeType: "image/jpeg",
        source: "camera_roll",
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().skipped).toBe(true);
  });

  it("should handle URL capture", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/captures/url",
      body: { url: "https://example.com/article" },
    });
    expect(res.statusCode).toBe(201);
  });
});
