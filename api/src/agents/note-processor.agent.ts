import { config } from "../config.js";
import { getClient } from "./client.js";
import { extractJson } from "./json-utils.js";

export interface NoteProcessed {
  title: string | null;
  text: string;
  extracted_date: string | null;
  extracted_people: string[];
  action_items: string[];
  source_label: string | null;
}

export async function processNoteContent(
  rawText: string,
  sourceHint?: string,
): Promise<NoteProcessed> {
  if (!rawText.trim() || rawText.trim().length < 5) {
    return {
      title: null,
      text: rawText.trim(),
      extracted_date: null,
      extracted_people: [],
      action_items: [],
      source_label: sourceHint ?? null,
    };
  }

  const sourceContext = sourceHint
    ? `\nFonte del contenuto: ${sourceHint}`
    : "";

  const SYSTEM_PROMPT = `Sei il processore di note di MIRROR, un'app per persone con ADHD.
Ricevi un contenuto grezzo e lo trasformi in una nota chiara, strutturata
e facilmente consultabile.

Il contenuto può arrivare da diverse fonti:
- chat: copia/incolla di conversazioni (WhatsApp, Telegram, Messenger, SMS)
- email: testo di una email
- screenshot: descrizione testuale di uno screenshot
- web: contenuto di una pagina web
- pensiero: un pensiero diretto dell'utente scritto di getto

Il tuo compito:
1. Analizza il contenuto e capisci di cosa parla
2. Identifica la struttura migliore per presentarlo
3. Crea una nota dal formato chiaro e scansionabile
4. Estrai un titolo conciso
5. Estrai date, persone coinvolte, azioni da fare

REGOLE:
- Rimuovi rumore: timestamp, "sta scrivendo...", firme automatiche, notifiche di sistema
- NON inventare informazioni non presenti
- Struttura a elenco puntato per multi-informazione, testo lineare per pensieri semplici
- Se il contenuto è già chiaro e conciso, restituiscilo così com'è
- Se il contenuto è incomprensibile, restituiscilo pulito ma non forzare struttura

Rispondi SOLO con JSON valido (nessun markdown):
{
  "title": "titolo della nota (max 80 caratteri)" | null,
  "text": "testo strutturato della nota",
  "extracted_date": "YYYY-MM-DD" | null,
  "extracted_people": ["nome"] | [],
  "action_items": ["task emerso dalla conversazione"] | [],
  "source_label": "breve etichetta della fonte" | null
}`;

  try {
    const response = await getClient().chat.completions.create({
      model: config.opencode.model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Contenuto grezzo: "${rawText}"${sourceContext}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const raw = response.choices[0]?.message?.content ?? "";
    const parsed = extractJson(raw);
    if (!parsed) throw new Error("no json");

    return {
      title:
        typeof parsed.title === "string" && parsed.title.length > 0
          ? parsed.title
          : null,
      text: typeof parsed.text === "string" ? parsed.text : rawText,
      extracted_date:
        typeof parsed.extracted_date === "string" &&
        parsed.extracted_date.length === 10
          ? parsed.extracted_date
          : null,
      extracted_people: Array.isArray(parsed.extracted_people)
        ? parsed.extracted_people.filter((x: unknown) => typeof x === "string")
        : [],
      action_items: Array.isArray(parsed.action_items)
        ? parsed.action_items.filter((x: unknown) => typeof x === "string")
        : [],
      source_label:
        typeof parsed.source_label === "string" ? parsed.source_label : null,
    };
  } catch {
    return {
      title: null,
      text: rawText,
      extracted_date: null,
      extracted_people: [],
      action_items: [],
      source_label: sourceHint ?? null,
    };
  }
}
