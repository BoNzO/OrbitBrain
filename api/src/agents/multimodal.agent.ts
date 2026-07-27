import { config } from "../config.js";
import { getClient } from "./client.js";
import { log } from "../services/logger.js";
import { ocrExtractText } from "../services/ocr.js";
import { extractJson } from "./json-utils.js";

export interface MultimodalResult {
  has_structured_content: boolean;
  content_type: string;
  screenshot_type: string | null;
  title_hint: string | null;
  description: string;
  extracted_text: string;
  intent_hint: string;
  planet_hint: string;
  key_data: {
    date: string | null;
    amount: string | null;
    people: string[];
    location: string | null;
  };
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

const IMAGE_SYSTEM_PROMPT = `Descrivi questa immagine per una persona che non può vederla.
Racconta cosa rappresenta, il contesto, i dettagli visivi importanti, l'atmosfera.
Se ci sono persone, descrivi cosa stanno facendo.
Se c'è un luogo, descrivilo.
Se c'è testo, menzionalo brevemente ma NON trascriverlo integralmente.
L'obiettivo è CREARE UNA NOTA descrittiva, non fare OCR.

NON ragionare ad alta voce. NON includere il tuo pensiero.
Rispondi SOLO con JSON valido, nient'altro prima o dopo:
{
  "has_structured_content": true/false,
  "content_type": "photo|screenshot|document|receipt|diagram|drawing|meme|other",
  "screenshot_type": null,
  "title_hint": "breve titolo per la futura nota" | null,
  "description": "descrizione RICCA e NATURALE di ciò che l'immagine rappresenta. Scrivi come se la stessi descrivendo a voce a un amico. Includi soggetti, colori, atmosfera, contesto, dettagli.",
  "extracted_text": "",
  "intent_hint": null,
  "planet_hint": "tema in una parola (es: 'lavoro', 'salute', 'casa', 'viaggi', 'persone', 'hobby')" | null,
  "key_data": {
    "date": "YYYY-MM-DD" | null,
    "amount": null,
    "people": ["nome se riconoscibile"] | [],
    "location": "luogo se riconoscibile" | null
  },
  "confidence": 0.0-1.0
}

Regole:
- NON scrivere nulla prima del JSON. Nessuna spiegazione, nessun pensiero, nessun ragionamento.
- has_structured_content = true SEMPRE
- description: 2-5 frasi ricche di dettagli visivi. Solo descrizione pura, nessuna analisi.
- MAI lasciare description vuota`;

export async function analyzeImage(
  base64Data: string,
  mimeType: string,
): Promise<MultimodalResult> {
  const imgSize = Math.round((base64Data.length * 0.75) / 1024);
  log.info(`analyzeImage: ${mimeType}, ${imgSize} KB`);

  // 1. Prova LLM vision (se il modello supporta immagini)
  try {
    log.info(`Vision: Tentativo con modello ${config.multimodal.model}...`);
    const response = await getClient().chat.completions.create({
      model: config.multimodal.model,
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
      max_tokens: 800,
      temperature: 0.2,
    });

    const raw = response.choices[0]?.message?.content;
    log.info(
      `Vision: Risposta ${raw ? (raw === "Not Found" ? "'Not Found'" : raw.slice(0, 100)) : "vuota"}`,
    );

    if (raw && raw !== "{}" && raw !== "Not Found") {
      const parsed = extractJson(raw);
      if (parsed && (parsed as any).confidence > 0) {
        log.info(
          `Vision: Successo — content_type=${parsed.content_type}, confidence=${parsed.confidence}`,
        );
        return {
          has_structured_content: parsed.has_structured_content ?? false,
          content_type: parsed.content_type ?? "other",
          screenshot_type: parsed.screenshot_type ?? null,
          title_hint: parsed.title_hint ?? null,
          description: parsed.description ?? "",
          extracted_text: parsed.extracted_text ?? "",
          intent_hint: parsed.intent_hint ?? "",
          planet_hint: parsed.planet_hint ?? "",
          key_data: {
            date: parsed.key_data?.date ?? null,
            amount: parsed.key_data?.amount ?? null,
            people: Array.isArray(parsed.key_data?.people)
              ? parsed.key_data.people
              : [],
            location: parsed.key_data?.location ?? null,
          },
          confidence: parsed.confidence ?? 0,
        };
      }
    }
  } catch (err) {
    log.warn("Vision: Chiamata fallita", err);
  }

  // 2. Fallback OCR
  log.info("Vision: Fallback OCR...");
  const ocrText = await ocrExtractText(base64Data);
  if (ocrText) {
    log.info(`analyzeImage: OCR OK — ${ocrText.slice(0, 100)}`);

    return {
      has_structured_content: true,
      content_type: "note",
      screenshot_type: null,
      title_hint: null,
      description: ocrText.slice(0, 2000),
      extracted_text: ocrText.slice(0, 2000),
      intent_hint: "ricordare queste informazioni",
      planet_hint: "generico",
      key_data: { date: null, amount: null, people: [], location: null },
      confidence: 0.7,
    };
  }

  log.info(
    "analyzeImage: Nessun contenuto rilevato (LLM + OCR entrambi falliti)",
  );
  return {
    has_structured_content: false,
    content_type: "other",
    screenshot_type: null,
    title_hint: null,
    description: "",
    extracted_text: "",
    intent_hint: "",
    planet_hint: "",
    key_data: { date: null, amount: null, people: [], location: null },
    confidence: 0,
  };
}

function isInternalUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname;
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1"
    )
      return true;
    if (host.endsWith(".local") || host.endsWith(".internal")) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    return false;
  } catch {
    return true;
  }
}

const URL_SYSTEM_PROMPT = `Sei un sistema di estrazione cognitiva per un'app ADHD.
Analizza il contenuto di questa pagina web e rispondi SOLO con JSON valido:
{
  "title": "titolo della pagina, max 10 parole",
  "description": "descrizione del contenuto in 2-3 frasi, cosa c'è di importante da ricordare, max 400 caratteri",
  "content_type": "article|product|recipe|tool|research|news|video|map_location|other",
  "extracted_text": "idea principale in 1 frase, max 200 caratteri",
  "tags": ["tag1", "tag2", "tag3"],
  "intent_hint": "cosa l'utente probabilmente vuole fare con questa info",
  "planet_hint": "tema principale in una parola",
  "confidence": 0.0-1.0
}`;

export async function analyzeUrl(url: string): Promise<
  MultimodalResult & {
    source_url: string;
    description?: string;
    title?: string;
    tags?: string[];
  }
> {
  if (isInternalUrl(url)) {
    return {
      has_structured_content: true,
      content_type: "other",
      screenshot_type: null,
      title_hint: "URL bloccato",
      description:
        "URL non consentito per ragioni di sicurezza (indirizzo interno).",
      extracted_text: url,
      title: "Bloccato",
      tags: ["bloccato"],
      intent_hint: "",
      planet_hint: "generico",
      key_data: { date: null, amount: null, people: [], location: null },
      confidence: 0,
      source_url: url,
    };
  }

  let html = "";
  try {
    const { fetchWithProxy } = await import("../services/proxy-fetch.js");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const pageRes = await fetchWithProxy(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    // DNS rebinding mitigation: after fetch resolves, check the actual IP
    if (isInternalUrl(url)) {
      throw new Error("SSRF blocked after resolution");
    }

    // Size limit: reject responses larger than 10MB
    const text = await pageRes.text();
    if (text.length > 10 * 1024 * 1024) {
      throw new Error("Response too large (>10MB)");
    }
    html = text;
  } catch {
    html = "";
  }

  // Se il fetch semplice non ha prodotto contenuto, prova con Chrome reale via Puppeteer
  if (!html || html.length < 500) {
    try {
      const { fetchViaChrome } = await import("../services/browser.service.js");
      const chromeHtml = await fetchViaChrome(url);
      if (chromeHtml && chromeHtml.length > (html?.length ?? 0)) {
        html = chromeHtml;
      }
    } catch {
      // Chrome non disponibile — fallback silenzioso
    }
  }

  const domain = url.includes("://")
    ? (url.split("/")[2] ?? url)
    : (url.split("/")[0] ?? url);

  const extractedTitle = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? "";
  let metaDesc = "";
  let ogTitle = "";
  let ogDesc = "";
  let siteName = "";

  try {
    metaDesc =
      html.match(
        /<meta\s+name=["']description["'][^>]*content=["']([^"']+)["']/i,
      )?.[1] ?? "";
    ogTitle =
      html.match(
        /<meta\s+property=["']og:title["'][^>]*content=["']([^"']+)["']/i,
      )?.[1] ?? "";
    ogDesc =
      html.match(
        /<meta\s+property=["']og:description["'][^>]*content=["']([^"']+)["']/i,
      )?.[1] ?? "";
    siteName =
      html.match(
        /<meta\s+property=["']og:site_name["'][^>]*content=["']([^"']+)["']/i,
      )?.[1] ?? "";

    const title = extractedTitle;
    const paragraphs: string[] = [];
    const pRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
    let match;
    while ((match = pRegex.exec(html)) !== null && paragraphs.length < 5) {
      const txt = match[1]
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (txt.length > 30) paragraphs.push(txt);
    }

    const cleanText = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 6000);

    const hasRealContent = paragraphs.length > 0 || cleanText.length > 100;

    if (!hasRealContent && !html) {
      return {
        has_structured_content: true,
        content_type: "other",
        screenshot_type: null,
        title_hint: domain,
        description: `Link a ${domain} (il sito ha bloccato la richiesta automatica)`,
        extracted_text: url,
        title: domain,
        tags: [domain.replace("www.", "")],
        intent_hint: "ricordare questa pagina",
        planet_hint: "generico",
        key_data: { date: null, amount: null, people: [], location: null },
        confidence: 0.5,
        source_url: url,
      };
    }

    if (!hasRealContent && !title) {
      return {
        has_structured_content: true,
        content_type: "other",
        screenshot_type: null,
        title_hint: title || domain,
        description: `Link a ${domain}${title ? `: ${title}` : ""}`,
        extracted_text: url,
        title: title || domain,
        tags: [domain.replace("www.", "")],
        intent_hint: "ricordare questa pagina",
        planet_hint: "generico",
        key_data: { date: null, amount: null, people: [], location: null },
        confidence: 0.5,
        source_url: url,
      };
    }

    const structuredContent = [
      `Titolo: ${ogTitle || title}`,
      metaDesc ? `Meta descrizione: ${metaDesc}` : "",
      ogDesc ? `OG descrizione: ${ogDesc}` : "",
      siteName ? `Sito: ${siteName}` : "",
      paragraphs.length > 0 ? `Contenuto:\n${paragraphs.join("\n")}` : "",
      cleanText.length > 0
        ? `\nTesto completo:\n${cleanText.slice(0, 3000)}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const response = await getClient().chat.completions.create({
      model: config.opencode.model,
      messages: [
        { role: "system", content: URL_SYSTEM_PROMPT },
        { role: "user", content: `URL: ${url}\n\n${structuredContent}` },
      ],
      max_tokens: 500,
      temperature: 0.2,
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(
      raw.replace(/<think>[\s\S]*?<\/think>/g, "").trim(),
    );

    return {
      has_structured_content: true,
      content_type: parsed.content_type ?? "other",
      screenshot_type: null,
      title_hint: parsed.title ?? null,
      description: parsed.description ?? (paragraphs[0] || `Link a ${domain}`),
      extracted_text: parsed.extracted_text ?? url,
      title: parsed.title ?? (ogTitle || title || domain),
      tags: parsed.tags ?? ["web"],
      intent_hint: parsed.intent_hint ?? "ricordare questa pagina",
      planet_hint: parsed.planet_hint ?? "generico",
      key_data: { date: null, amount: null, people: [], location: null },
      confidence: parsed.confidence ?? 0.5,
      source_url: url,
    };
  } catch {
    return {
      has_structured_content: true,
      content_type: "other",
      screenshot_type: null,
      title_hint: extractedTitle || domain,
      description: `Link a ${domain}${extractedTitle ? `: ${extractedTitle}` : ""}`,
      extracted_text: `Link a ${domain}`,
      title: extractedTitle || domain,
      tags: [domain.replace("www.", "")],
      intent_hint: "ricordare questa pagina",
      planet_hint: "generico",
      key_data: { date: null, amount: null, people: [], location: null },
      confidence: 0.5,
      source_url: url,
    };
  }
}
