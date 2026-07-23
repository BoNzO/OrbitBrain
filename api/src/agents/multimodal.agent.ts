import { config } from "../config.js";
import { getClient } from "./client.js";
import { log } from "../services/logger.js";
import { ocrExtractText } from "../services/ocr.js";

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
  const imgSize = Math.round((base64Data.length * 0.75) / 1024);
  log.info(`analyzeImage: ${mimeType}, ${imgSize} KB`);

  // 1. Prova LLM vision
  try {
    log.info("Vision: Invio richiesta al LLM...");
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
      max_tokens: 300,
      temperature: 0.1,
    });

    const raw = response.choices[0]?.message?.content;
    log.info(
      `Vision: Risposta ${raw ? (raw === "Not Found" ? "'Not Found'" : raw.slice(0, 100)) : "vuota"}`,
    );

    if (raw && raw !== "{}" && raw !== "Not Found") {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.confidence > 0) {
          log.info(
            `Vision: Successo — content_type=${parsed.content_type}, confidence=${parsed.confidence}`,
          );
          return parsed;
        }
      } catch (parseErr) {
        log.warn("Vision: Risposta JSON non valida", parseErr);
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

    // Invia il testo OCR al LLM per analisi e spiegazione
    log.info("Vision: Analisi LLM del testo OCR...");
    try {
      const analysisResponse = await getClient().chat.completions.create({
        model: config.opencode.model,
        messages: [
          {
            role: "system",
            content:
              "Sei un assistente che analizza testi estratti da screenshot tramite OCR. " +
              "Spiega cosa contiene il testo, qual è il tema principale, e riscrivilo in modo chiaro e strutturato. " +
              "Rispondi in italiano.",
          },
          {
            role: "user",
            content: `Testo estratto da un'immagine tramite OCR:\n\n${ocrText.slice(0, 2000)}`,
          },
        ],
        max_tokens: 500,
        temperature: 0.3,
      });

      const analysis = analysisResponse.choices[0]?.message?.content ?? "";
      log.info(`Vision: Analisi LLM completata (${analysis.length} caratteri)`);

      // Combina analisi LLM + OCR + immagine (data URI)
      const fullText = `${analysis}\n\n---\nTesto OCR originale:\n${ocrText.slice(0, 500)}\n\n![immagine](data:${mimeType};base64,${base64Data.slice(0, 100)}...[truncata])`;

      return {
        has_structured_content: true,
        content_type: "note",
        extracted_text: fullText.slice(0, 1000),
        intent_hint: "analizzare questa immagine",
        planet_hint: "generico",
        confidence: 0.8,
      };
    } catch (err) {
      log.warn("Vision: Analisi LLM del testo OCR fallita, uso solo OCR", err);
      return {
        has_structured_content: true,
        content_type: "note",
        extracted_text: `Testo estratto dall'immagine:\n${ocrText.slice(0, 1000)}`,
        intent_hint: "ricordare queste informazioni",
        planet_hint: "generico",
        confidence: 0.7,
      };
    }
  }

  log.info(
    "analyzeImage: Nessun contenuto rilevato (LLM + OCR entrambi falliti)",
  );
  return {
    has_structured_content: false,
    content_type: "other",
    extracted_text: "",
    intent_hint: "",
    planet_hint: "",
    confidence: 0,
  };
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
  let html = "";
  try {
    const { fetchWithProxy } = await import("../services/proxy-fetch.js");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const pageRes = await fetchWithProxy(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    html = pageRes.text;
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
    const metaDesc =
      html.match(
        /<meta\s+name=["']description["'][^>]*content=["']([^"']+)["']/i,
      )?.[1] ?? "";
    const ogTitle =
      html.match(
        /<meta\s+property=["']og:title["'][^>]*content=["']([^"']+)["']/i,
      )?.[1] ?? "";
    const ogDesc =
      html.match(
        /<meta\s+property=["']og:description["'][^>]*content=["']([^"']+)["']/i,
      )?.[1] ?? "";
    const siteName =
      html.match(
        /<meta\s+property=["']og:site_name["'][^>]*content=["']([^"']+)["']/i,
      )?.[1] ?? "";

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
        extracted_text: url,
        description: `Link a ${domain} (il sito ha bloccato la richiesta automatica)`,
        title: domain,
        tags: [domain.replace("www.", "")],
        intent_hint: "ricordare questa pagina",
        planet_hint: "generico",
        confidence: 0.5,
        source_url: url,
      };
    }

    if (!hasRealContent && !title) {
      return {
        has_structured_content: true,
        content_type: "other",
        extracted_text: url,
        description: `Link a ${domain}${title ? `: ${title}` : ""}`,
        title: title || domain,
        tags: [domain.replace("www.", "")],
        intent_hint: "ricordare questa pagina",
        planet_hint: "generico",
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
    const parsed = JSON.parse(raw);

    return {
      has_structured_content: true,
      content_type: parsed.content_type ?? "other",
      extracted_text: parsed.extracted_text ?? url,
      description: parsed.description ?? (paragraphs[0] || `Link a ${domain}`),
      title: parsed.title ?? (ogTitle || title || domain),
      tags: parsed.tags ?? ["web"],
      intent_hint: parsed.intent_hint ?? "ricordare questa pagina",
      planet_hint: parsed.planet_hint ?? "generico",
      confidence: parsed.confidence ?? 0.5,
      source_url: url,
    };
  } catch {
    return {
      has_structured_content: true,
      content_type: "other",
      extracted_text: `Link a ${domain}`,
      description: `Link a ${domain}${extractedTitle ? `: ${extractedTitle}` : ""}`,
      title: extractedTitle || domain,
      tags: [domain.replace("www.", "")],
      intent_hint: "ricordare questa pagina",
      planet_hint: "generico",
      confidence: 0.5,
      source_url: url,
    };
  }
}
