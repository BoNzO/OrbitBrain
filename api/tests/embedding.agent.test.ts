import { describe, it, expect, vi } from "vitest";
import {
  cosineSimilarity,
  topKSimilar,
} from "../src/agents/embedding.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: vi.fn(function () {
    return { embeddings: { create: mockCreate } };
  }),
}));
vi.mock("@xenova/transformers", () => ({
  pipeline: vi.fn().mockResolvedValue({
    __esModule: true,
    default: vi.fn(),
  }),
}));

describe("EmbeddingAgent", () => {
  it("computes cosine similarity", () => {
    const a = [1, 0, 0];
    const b = [1, 0, 0];
    expect(cosineSimilarity(a, b)).toBeCloseTo(1);
  });

  it("returns top K similar from candidates", () => {
    const query = [1, 0, 0];
    const candidates = [
      { id: "a", embedding: [1, 0, 0] },
      { id: "b", embedding: [-1, 0, 0] },
      { id: "c", embedding: [0.9, 0.1, 0] },
    ];
    const top = topKSimilar(query, candidates, 2);
    expect(top).toHaveLength(2);
    expect(top[0].id).toBe("a");
  });
});
