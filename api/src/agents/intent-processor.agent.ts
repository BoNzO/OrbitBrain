import { config } from "../config.js";
import { getClient } from "./client.js";
import { today, addDays, parseDateFromText } from "./date-utils.js";
import { extractJson } from "./json-utils.js";

export interface IntentProcessed {
  cleaned_text: string;
  event_date: string | null;
  event_summary: string | null;
  urgency: "oggi" | "settimana" | "indefinito";
}

function capitaliseFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function detectUrgency(text: string): "oggi" | "settimana" | "indefinito" {
  const lower = text.toLowerCase();
  const urgentWords = [
    "subito",
    "urgente",
    "immediatamente",
    "scade oggi",
    "entro oggi",
    "entro stasera",
  ];
  if (urgentWords.some((w) => lower.includes(w))) return "oggi";
  const settimanaWords = [
    "questa settimana",
    "entro venerd",
    "entro sabato",
    "fine settimana",
  ];
  if (settimanaWords.some((w) => lower.includes(w))) return "settimana";
  // "oggi" alone is often temporal context, not urgency
  const weekDays = [
    "luned",
    "marted",
    "mercoled",
    "gioved",
    "venerd",
    "sabato",
    "domenica",
  ];
  if (weekDays.some((w) => lower.includes(w))) return "settimana";
  if (lower.includes("domani")) return "settimana";
  if (lower.includes("oggi") && !lower.includes("domani")) return "oggi";
  return "indefinito";
}

function cleanTextLocally(text: string): string {
  let cleaned = text;
  // Step 1: Remove temporal references first
  const temporals = [
    "domani mattina",
    "domani pomeriggio",
    "domani sera",
    "domani",
    "oggi pomeriggio",
    "oggi",
    "stasera",
    "stanotte",
    "la prossima settimana",
    "questa settimana",
    "lunedì prossimo",
    "martedì prossimo",
    "mercoledì prossimo",
    "giovedì prossimo",
    "venerdì prossimo",
    "sabato prossimo",
    "domenica prossima",
    "lunedì",
    "martedì",
    "mercoledì",
    "giovedì",
    "venerdì",
    "sabato",
    "domenica",
  ];
  for (const temporal of temporals) {
    const regex = new RegExp(
      "\\b" + temporal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b",
      "gi",
    );
    cleaned = cleaned.replace(regex, "").trim();
  }
  // Step 2: Remove filler words
  const fillers = [
    "devo assolutamente",
    "devo",
    "bisogna che",
    "bisogna",
    "non dimenticare di",
    "non dimenticare",
    "mi devo ricordare di",
    "mi devo ricordare",
    "mi raccomando",
    "assolutamente",
    "mi sono dimenticato di",
    "non scordare di",
    "ricordati di",
  ];
  for (const filler of fillers) {
    const regex = new RegExp(
      filler.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "gi",
    );
    cleaned = cleaned.replace(regex, "").trim();
  }
  // Step 3: Transform indirect requests into actionable intents
  // "X mi ha detto che Y" → "Y (X)",  "il capo ha chiesto di fare Y" → "Y (capo)"
  function toInfinitive(word: string): string {
    const map: Record<string, string> = {
      consegnato: "Consegnare",
      consegnata: "Consegnare",
      consegnati: "Consegnare",
      fatto: "Fare",
      fatta: "Fare",
      fatti: "Fare",
      fatte: "Fare",
      preparato: "Preparare",
      preparata: "Preparare",
      comprato: "Comprare",
      comprata: "Comprare",
      pulito: "Pulire",
      pulita: "Pulire",
      sistemato: "Sistemare",
      portato: "Portare",
      portata: "Portare",
      mandato: "Mandare",
      mandata: "Mandare",
      scritto: "Scrivere",
      inviato: "Inviare",
      letto: "Leggere",
      visto: "Vedere",
    };
    return map[word.toLowerCase()] ?? word;
  }

  function makeActionable(text: string): string {
    let s = text.trim();
    const vaPattern = /^(il|la|i|le)\s+(.+?)\s+va\s+(\S+)\s*(.*)$/i;
    const vaMatch = s.match(vaPattern);
    if (vaMatch && !vaMatch[3].match(/^[a-zàèéìòù]{2,4}$/i)) {
      return `${toInfinitive(vaMatch[3])} ${vaMatch[1]} ${vaMatch[2]}${vaMatch[4] ? " " + vaMatch[4].trim() : ""}`;
    }
    s = s.replace(/^(va|vanno|da|di)\s+/i, "");
    return capitaliseFirst(s);
  }

  const indirectPatterns = [
    {
      regex: /(.+?)\s+mi ha detto che\s+(.+)/i,
      transform: (m: RegExpMatchArray) =>
        `${makeActionable(m[2])} (${capitaliseFirst(m[1].trim())})`,
    },
    {
      regex: /(.+?)\s+ha chiesto di\s+(.+)/i,
      transform: (m: RegExpMatchArray) =>
        `${makeActionable(m[2])} (${capitaliseFirst(m[1].trim())})`,
    },
    {
      regex: /(.+?)\s+ha detto di\s+(.+)/i,
      transform: (m: RegExpMatchArray) =>
        `${makeActionable(m[2])} (${capitaliseFirst(m[1].trim())})`,
    },
    {
      regex: /(.+?)\s+vuole che\s+(.+)/i,
      transform: (m: RegExpMatchArray) =>
        `${makeActionable(m[2].replace(/^io /i, ""))} (${capitaliseFirst(m[1].trim())})`,
    },
  ];
  for (const { regex, transform } of indirectPatterns) {
    const match = cleaned.match(regex);
    if (match) {
      cleaned = transform(match);
      break;
    }
  }

  // Step 4: Compress multiple spaces
  cleaned = cleaned.replace(/\s+/g, " ").trim();
  return capitaliseFirst(cleaned);
}

export async function processIntentText(
  rawText: string,
): Promise<IntentProcessed> {
  const trimmed = rawText.trim();
  if (!trimmed || trimmed.length < 3) {
    return {
      cleaned_text: capitaliseFirst(trimmed),
      event_date: null,
      event_summary: null,
      urgency: "indefinito",
    };
  }

  // Try LLM enhancement
  const todayStr = today();
  const tomorrowStr = addDays(todayStr, 1);

  const SYSTEM_PROMPT = `Ripulisci questo pensiero. Togli parole come "devo", "bisogna", "non dimenticare".
Togli riferimenti temporali (domani, oggi, stasera...).
Capitalizza prima lettera. Mantieni significato esatto.

Se il testo contiene frasi indirette come "X mi ha detto che Y", "X ha chiesto di Y", "secondo X bisogna fare Y":
- Trasforma in un intent attivo all'infinito
- Esempio: "Alice mi ha detto che il progetto va consegnato" → "Consegnare il progetto (Alice)"
- Esempio: "Mario mi ha chiesto di chiamarlo per la riunione" → "Chiamare Mario per la riunione"
- Esempio: "il capo ha detto di finire il report" → "Finire il report (capo)"
- Togli "mi ha detto", "mi ha chiesto", "secondo X", "ha detto di", "ha chiesto di"

Oggi è ${todayStr}, domani è ${tomorrowStr}.

Rispondi SOLO con JSON:
{"cleaned_text":"testo pulito","event_date":"YYYY-MM-DD o null","event_summary":"riassunto o null","urgency":"oggi|settimana|indefinito"}`;

  try {
    const response = await getClient().chat.completions.create({
      model: config.opencode.model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Pensiero: "${trimmed}"` },
      ],
      temperature: 0.1,
      max_tokens: 200,
    });

    const raw = response.choices?.[0]?.message?.content ?? "";
    const parsed = extractJson(raw);
    if (
      parsed &&
      typeof parsed.cleaned_text === "string" &&
      parsed.cleaned_text.length > 0
    ) {
      return {
        cleaned_text: capitaliseFirst(parsed.cleaned_text),
        event_date:
          typeof parsed.event_date === "string" &&
          parsed.event_date.length === 10
            ? parsed.event_date
            : parseDateFromText(trimmed),
        event_summary:
          typeof parsed.event_summary === "string" &&
          parsed.event_summary.length > 0
            ? parsed.event_summary
            : null,
        urgency: ["oggi", "settimana", "indefinito"].includes(parsed.urgency)
          ? parsed.urgency
          : detectUrgency(trimmed),
      };
    }
  } catch {
    // LLM fallback — use local processing
  }

  // Local processing (always works)
  const cleaned = cleanTextLocally(trimmed);
  const summary = cleaned.length > 60 ? cleaned.slice(0, 60) + "…" : null;
  return {
    cleaned_text: cleaned,
    event_date: parseDateFromText(trimmed),
    event_summary: summary,
    urgency: detectUrgency(trimmed),
  };
}
