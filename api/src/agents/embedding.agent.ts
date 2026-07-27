import { pipeline } from "@xenova/transformers";

const MODEL = "Xenova/all-MiniLM-L6-v2";
const DIMENSIONS = 384;

let extractorPromise: Promise<any> | null = null;

async function getExtractor(): Promise<any> {
  if (!extractorPromise) {
    extractorPromise = pipeline("feature-extraction", MODEL).catch((err) => {
      console.error(
        "[Embedding] Failed to load model, will retry on next call:",
        err,
      );
      extractorPromise = null;
      throw err;
    });
  }
  return extractorPromise;
}

export async function generateEmbedding(
  text: string,
): Promise<{ values: number[]; model: string; dimensions: number }> {
  try {
    const ext = await getExtractor();
    const result = await ext(text, { pooling: "mean", normalize: true });
    if (!result || !result.data) {
      return { values: [], model: MODEL, dimensions: 0 };
    }
    return {
      values: Array.from(result.data) as number[],
      model: MODEL,
      dimensions: DIMENSIONS,
    };
  } catch {
    return { values: [], model: MODEL, dimensions: 0 };
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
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
