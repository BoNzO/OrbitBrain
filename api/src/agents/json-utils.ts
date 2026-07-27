/**
 * Extract JSON from an LLM response that may contain:
 * - <think> reasoning tags
 * - ```json code fences
 * - Explanatory text before/after JSON
 * Returns the parsed JSON object or null.
 */
export function extractJson<T = Record<string, unknown>>(
  raw: string,
): T | null {
  if (!raw) return null;

  // Strip reasoning tags
  let cleaned = raw.replace(/<think>[\s\S]*?<\/think>/g, "").trim();

  // Strip ```json and ``` code fences
  cleaned = cleaned.replace(/```json|```/g, "").trim();

  // Find JSON boundaries
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    cleaned = cleaned.slice(start, end + 1);
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}
