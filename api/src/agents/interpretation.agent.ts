import OpenAI from "openai";
import { config } from "../config.js";
import type { InterpretationResult, IntentUrgency } from "../types.js";

const client = new OpenAI({
  apiKey: config.opencode.apiKey,
  baseURL: config.opencode.baseUrl,
});

const SYSTEM_PROMPT = `Sei il motore cognitivo di MIRROR, un'app per persone con ADHD.
Interpreta i pensieri dell'utente. Rispondi SOLO con JSON valido:
{
  "type": "intent" | "context" | "ambiguous",
  "content": "versione pulita del pensiero",
  "urgency": "oggi" | "settimana" | "indefinito",
  "planet_hint": "tema in una parola",
  "needs_clarification": boolean,
  "clarification_question": "domanda breve se ambiguo"
}
- intent = qualcosa da fare
- context = informazione da ricordare
- ambiguous = chiedi UNA domanda, max 10 parole
- planet_hint = tema principale (es. "lavoro", "salute", "musica")`;

export async function interpretCapture(
  rawText: string,
  existingPlanetNames: string[],
): Promise<InterpretationResult> {
  const context =
    existingPlanetNames.length > 0
      ? `\nPianeti esistenti: ${existingPlanetNames.join(", ")}`
      : "";

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Pensiero: "${rawText}"${context}` },
    ],
    temperature: 0.3,
    max_tokens: 300,
  });

  try {
    const parsed = JSON.parse(
      response.choices[0]?.message?.content ?? "{}",
    );
    return {
      type: parsed.type ?? "context",
      content: parsed.content ?? rawText,
      urgency: parsed.urgency as IntentUrgency | undefined,
      planet_hint: parsed.planet_hint,
      needs_clarification: parsed.needs_clarification ?? false,
      clarification_question: parsed.clarification_question,
    };
  } catch {
    return { type: "context", content: rawText, needs_clarification: false };
  }
}
