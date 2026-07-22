import { config } from "../config.js";
import { getClient } from "./client.js";

export async function generateEmbedding(
  text: string,
): Promise<{ values: number[]; model: string; dimensions: number }> {
  try {
    const response = await getClient().embeddings.create({
      model: config.opencode.model,
      input: text,
    });
    if (!response.data?.[0]?.embedding) {
      return { values: [], model: config.opencode.model, dimensions: 0 };
    }
    return {
      values: response.data[0].embedding,
      model: response.model,
      dimensions: response.data[0].embedding.length,
    };
  } catch {
    return { values: [], model: config.opencode.model, dimensions: 0 };
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const dot = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const normA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const normB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  if (normA === 0 || normB === 0) return 0;
  return dot / (normA * normB);
}

export function topKSimilar(
  query: number[],
  candidates: Array<{ embedding: number[] } & Record<string, unknown>>,
  k: number,
  minSimilarity = 0,
): Array<{ similarity: number } & Record<string, unknown>> {
  return candidates
    .map((c) => ({ ...c, similarity: cosineSimilarity(query, c.embedding) }))
    .filter((c) => c.similarity >= minSimilarity)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, k);
}
