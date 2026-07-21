import OpenAI from "openai";
import { config } from "../config.js";

const client = new OpenAI({
  apiKey: config.opencode.apiKey,
  baseURL: config.opencode.baseUrl,
});

export interface MultimodalResult {
  has_structured_content: boolean;
  content_type: string;
  extracted_text: string;
  intent_hint: string;
  planet_hint: string;
  confidence: number;
  source_url?: string;
}

const STRUCTURED_TYPES = new Set([
  "note",
  "list",
  "article",
  "code",
  "diagram",
  "whiteboard",
  "receipt",
  "document",
  "book_page",
  "message",
  "email",
  "search_result",
  "map_location",
  "product",
  "recipe",
  "schedule",
]);

const IGNORE_TYPES = new Set([
  "photo_people",
  "photo_landscape",
  "photo_food",
  "photo_selfie",
  "photo_animal",
  "abstract_art",
]);

export function isStructuredContent(
  contentType: string,
  confidence: number,
): boolean {
  if (confidence < 0.6) return false;
  if (IGNORE_TYPES.has(contentType)) return false;
  return STRUCTURED_TYPES.has(contentType);
}

const IMAGE_SYSTEM_PROMPT = `Sei un sistema di estrazione cognitiva per un'app ADHD.
Analizza questa immagine e rispondi SOLO con JSON valido:
{
  "has_structured_content": boolean,
  "content_type": "note|list|article|code|whiteboard|receipt|document|book_page|message|product|recipe|map_location|photo_people|photo_landscape|photo_food|other",
  "extracted_text": "testo/contenuto principale estratto, max 300 caratteri",
  "intent_hint": "cosa l'utente probabilmente vuole fare con questa info",
  "planet_hint": "tema principale in una parola",
  "confidence": 0.0-1.0
}

Regole:
- has_structured_content = true SOLO se c'è testo o informazione strutturata
- Per foto di persone/paesaggi/cibo senza testo: has_structured_content = false
- extracted_text deve essere la sintesi del contenuto, non una trascrizione letterale
- planet_hint deve essere un tema (es: "lavoro", "salute", "studio", "quotidiano")`;

export async function analyzeImage(
  base64Data: string,
  mimeType: string,
): Promise<MultimodalResult> {
  try {
    const response = await client.chat.completions.create({
      model: config.opencode.model,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64Data}`,
                detail: "low",
              },
            },
            { type: "text", text: IMAGE_SYSTEM_PROMPT },
          ],
        },
      ],
      max_tokens: 300,
      temperature: 0.1,
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    return JSON.parse(raw);
  } catch {
    return {
      has_structured_content: false,
      content_type: "other",
      extracted_text: "",
      intent_hint: "",
      planet_hint: "",
      confidence: 0,
    };
  }
}

const URL_SYSTEM_PROMPT = `Sei un sistema di estrazione cognitiva per un'app ADHD.
Analizza il contenuto di questa pagina web e rispondi SOLO con JSON valido:
{
  "has_structured_content": true,
  "content_type": "article|product|recipe|tool|research|news|video|map_location|other",
  "extracted_text": "idea principale / cosa è importante ricordare, max 200 caratteri",
  "intent_hint": "cosa l'utente probabilmente vuole fare con questa info",
  "planet_hint": "tema principale in una parola",
  "confidence": 0.9
}`;

export async function analyzeUrl(
  url: string,
): Promise<MultimodalResult & { source_url: string }> {
  try {
    const pageRes = await fetch(url, {
      headers: { "User-Agent": "MIRROR/1.0 (cognitive capture agent)" },
      signal: AbortSignal.timeout(8000),
    });
    const html = await pageRes.text();

    const textContent = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 3000);

    const response = await client.chat.completions.create({
      model: config.opencode.model,
      messages: [
        { role: "system", content: URL_SYSTEM_PROMPT },
        {
          role: "user",
          content: `URL: ${url}\n\nContenuto pagina:\n${textContent}`,
        },
      ],
      max_tokens: 250,
      temperature: 0.1,
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw);
    return { ...parsed, source_url: url };
  } catch {
    return {
      has_structured_content: true,
      content_type: "other",
      extracted_text: `Link salvato: ${url}`,
      intent_hint: "ricordare questa pagina",
      planet_hint: "generico",
      confidence: 0.5,
      source_url: url,
    };
  }
}
