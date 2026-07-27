/**
 * Extract JSON from an LLM response that may contain:
 * - <think> reasoning tags
 * - ```json code fences
 * - Explanatory text before/after JSON
 * Returns the parsed JSON object or null.
 */
export function extractJson(raw: string): any {
  if (!raw) return null;

  let cleaned = raw.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  cleaned = cleaned.replace(/```json|```/g, "").trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    cleaned = cleaned.slice(start, end + 1);
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}
