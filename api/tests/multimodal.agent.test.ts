import { describe, it, expect, vi } from "vitest";
import {
  analyzeImage,
  analyzeUrl,
  isStructuredContent,
} from "../src/agents/multimodal.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: vi.fn(function () {
    return { chat: { completions: { create: mockCreate } } };
  }),
}));

describe("MultimodalAgent", () => {
  it("analyzes image and extracts structured content", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              has_structured_content: true,
              content_type: "note",
              extracted_text: "Comprare latte e pane",
              intent_hint: "lista della spesa",
              planet_hint: "quotidiano",
              confidence: 0.9,
            }),
          },
        },
      ],
    } as any);

    const fakeBase64 = Buffer.from("fake image").toString("base64");
    const result = await analyzeImage(fakeBase64, "image/jpeg");
    expect(result.has_structured_content).toBe(true);
    expect(result.extracted_text).toBeDefined();
    expect(result.content_type).toBeDefined();
  });

  it("should detect structured content in screenshots", () => {
    expect(isStructuredContent("note", 0.8)).toBe(true);
    expect(isStructuredContent("photo_people", 0.9)).toBe(false);
    expect(isStructuredContent("photo_landscape", 0.95)).toBe(false);
  });

  it("should analyze URL and extract relevant content", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        text: vi
          .fn()
          .mockResolvedValue(
            "<html><body><p>Articolo sulla produttività</p></body></html>",
          ),
        ok: true,
      }),
    );

    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              has_structured_content: true,
              content_type: "article",
              extracted_text: "Articolo sulla produttività",
              intent_hint: "leggere dopo",
              planet_hint: "studio",
              confidence: 0.88,
            }),
          },
        },
      ],
    } as any);

    const result = await analyzeUrl("https://example.com/article");
    expect(result.extracted_text).toBeDefined();
    expect(result.content_type).toBeDefined();
  });
});
