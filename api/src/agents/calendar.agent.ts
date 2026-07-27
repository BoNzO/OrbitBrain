import { getClient } from "./client.js";
import { config } from "../config.js";
import { today, parseDateFromText } from "./date-utils.js";
import { extractJson } from "./json-utils.js";

export interface CalendarEvent {
  event_date: string | null;
  event_summary: string | null;
}

function generateSummary(text: string): string | null {
  if (text.length < 5) return null;
  return text.length > 60 ? text.slice(0, 60) + "…" : text;
}

export async function extractCalendarEvent(
  text: string,
  explicitDate?: string,
): Promise<CalendarEvent> {
  if (explicitDate) {
    return { event_date: explicitDate, event_summary: null };
  }

  if (text.length < 5) {
    return { event_date: null, event_summary: null };
  }

  // Local date parsing (always works)
  const localDate = parseDateFromText(text);
  const localSummary = generateSummary(text);

  // Try LLM enhancement (best-effort)
  try {
    const client = getClient();
    const res = await client.chat.completions.create({
      model: config.opencode.model,
      messages: [
        {
          role: "system",
          content: `Sei un assistente che estrae date da testi di intent.
Oggi è ${today()}.
Analizza il testo e determina la data più probabile.
Rispondi SOLO con JSON: { "event_date": "YYYY-MM-DD" | null, "event_summary": "breve riassunto" | null }`,
        },
        { role: "user", content: text },
      ],
      temperature: 0.1,
      max_tokens: 100,
    });

    const raw = res.choices?.[0]?.message?.content ?? "";
    const parsed = extractJson(raw);
    if (!parsed) throw new Error("no json");
    return {
      event_date: parsed.event_date ?? localDate,
      event_summary: parsed.event_summary ?? localSummary,
    };
  } catch {
    // LLM unavailable — use local parse
    return { event_date: localDate, event_summary: localSummary };
  }
}
