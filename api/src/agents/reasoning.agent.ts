import OpenAI from "openai";
import { config } from "../config.js";
import type { Insight, InsightType } from "../types.js";

const client = new OpenAI({
  apiKey: config.opencode.apiKey,
  baseURL: config.opencode.baseUrl,
});

const REASONING_PROMPT = `Sei un osservatore cognitivo. Hai accesso al modello mentale di un utente con ADHD.
Il tuo compito è trovare pattern, connessioni sorprendenti e insight che l'utente non vede da solo.

Rispondi SOLO con JSON:
{
  "insights": [
    {
      "type": "connection|pattern|contradiction|abandoned|emerging",
      "title": "titolo breve (max 8 parole)",
      "body": "descrizione in 1-2 frasi, in seconda persona (tu), diretta e specifica",
      "planet_ids": ["id_pianeta_coinvolto"]
    }
  ]
}

Tipi di insight:
- connection: due note/pianeti parlano la stessa idea da angolazioni diverse
- pattern: comportamento ricorrente nel tempo (es. ogni volta che scrivi X, poi succede Y)
- contradiction: due note si contraddicono
- abandoned: idea con molta energia iniziale, poi abbandonata
- emerging: tema che appare spesso ma non ha ancora un pianeta dedicato

Regole:
- Max 5 insight per sessione
- Solo insight specifici e verificabili dal corpus — niente di generico
- Il tono deve essere quello di un amico che ti conosce bene, non di un assistente
- Non generare insight ovvi — solo quelli che sorprenderebbero l'utente`;

interface CognitiveSummary {
  planets: Array<{
    id: string;
    name: string;
    note_count: number;
    sample_notes?: string[];
  }>;
  recent_notes: string[];
  total_notes: number;
  date_range?: { from: string; to: string };
}

export async function generateInsights(
  model: CognitiveSummary,
): Promise<Omit<Insight, "id" | "seen" | "created_at">[]> {
  const summary = `
Sistema cognitivo dell'utente:
- ${model.total_notes} note totali in ${model.planets.length} pianeti
- Pianeti: ${model.planets.map((p) => `${p.name} (${p.note_count} note)`).join(", ")}
- Note recenti (ultime 48h): ${model.recent_notes.slice(0, 20).join(" | ")}
${model.date_range ? `- Periodo analizzato: dal ${model.date_range.from} al ${model.date_range.to}` : ""}

Note campione per pianeta:
${model.planets
  .map(
    (p) =>
      `[${p.id}] ${p.name}: ${(p.sample_notes ?? []).slice(0, 3).join(" / ")}`,
  )
  .join("\n")}
`;

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: "system", content: REASONING_PROMPT },
      { role: "user", content: summary },
    ],
    temperature: 0.6,
    max_tokens: 1000,
  });

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content ?? "{}");
    return (parsed.insights ?? []).map(
      (i: Omit<Insight, "id" | "seen" | "created_at">) => ({
        type: i.type as InsightType,
        title: i.title,
        body: i.body,
        planet_ids: i.planet_ids ?? [],
        surface_layer: "mente",
      }),
    );
  } catch {
    return [];
  }
}
