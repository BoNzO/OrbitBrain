import { randomUUID } from "crypto";
import { getDb } from "../db/client.js";
import { interpretCapture } from "../agents/interpretation.agent.js";
import { processNoteContent } from "../agents/note-processor.agent.js";
import { processIntentText } from "../agents/intent-processor.agent.js";
import {
  generateEmbedding,
  cosineSimilarity,
} from "../agents/embedding.agent.js";
import {
  getAllPlanets,
  createPlanet,
  incrementPlanetMass,
  checkEvolution,
} from "./planet.service.js";
import type { Capture, CaptureSource, Planet } from "../types.js";

const ASSIGN_THRESHOLD = 0.5;

interface ProcessCaptureInput {
  rawText: string;
  source: CaptureSource;
  audioTranscript?: string;
  title?: string;
  tags?: string[];
  imageUrl?: string | null;
  ocrText?: string;
}

interface ProcessCaptureResult {
  capture: Capture;
  planet: Planet | null;
  needsClarification: boolean;
  clarificationQuestion?: string;
  evolved: boolean;
}

let centroidsCache: { data: Map<string, number[]>; timestamp: number } | null =
  null;
const CENTROIDS_TTL = 5000; // 5 seconds

function computePlanetCentroids(): Map<string, number[]> {
  // Return cached centroids if still valid
  if (centroidsCache && Date.now() - centroidsCache.timestamp < CENTROIDS_TTL) {
    return centroidsCache.data;
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT n.planet_id, n.embedding FROM notes n
       WHERE n.planet_id IS NOT NULL AND n.embedding IS NOT NULL`,
    )
    .all() as { planet_id: string; embedding: string }[];

  const accum = new Map<string, { sum: number[]; count: number }>();

  for (const row of rows) {
    const emb: number[] = JSON.parse(row.embedding);
    let entry = accum.get(row.planet_id);
    if (!entry) {
      entry = { sum: new Array(emb.length).fill(0), count: 0 };
      accum.set(row.planet_id, entry);
    }
    for (let i = 0; i < emb.length; i++) entry.sum[i] += emb[i];
    entry.count++;
  }

  const centroids = new Map<string, number[]>();
  for (const [pid, { sum, count }] of accum) {
    centroids.set(
      pid,
      sum.map((v) => v / count),
    );
  }

  centroidsCache = { data: centroids, timestamp: Date.now() };
  return centroids;
}

export function invalidateCentroidsCache(): void {
  centroidsCache = null;
}

function findBestPlanetByEmbedding(
  noteEmbedding: number[],
  centroids: Map<string, number[]>,
  planets: Planet[],
): { planet: Planet; similarity: number } | null {
  let best: { planet: Planet; similarity: number } | null = null;

  for (const planet of planets) {
    const centroid = centroids.get(planet.id);
    if (!centroid) continue;
    const sim = cosineSimilarity(noteEmbedding, centroid);
    if (sim >= ASSIGN_THRESHOLD && (!best || sim > best.similarity)) {
      best = { planet, similarity: sim };
    }
  }
  return best;
}

export async function processCapture(
  input: ProcessCaptureInput,
): Promise<ProcessCaptureResult> {
  const db = getDb();
  const planets = getAllPlanets(false);
  const planetNames = planets.map((p) => p.name);

  // Temporal check: if the text contains temporal references, force intent
  const temporalWords = [
    "domani",
    "oggi",
    "stasera",
    "stanotte",
    "dopodomani",
    "lunedì",
    "lunedì",
    "martedì",
    "martedì",
    "mercoledì",
    "mercoledì",
    "giovedì",
    "giovedì",
    "venerdì",
    "venerdì",
    "sabato",
    "domenica",
    "settimana",
    "mese prossimo",
    "prossima",
    "entro",
    "scade",
    "scadenza",
    "subito",
    "urgente",
  ];
  const lower = input.rawText.toLowerCase().trim();
  const hasTemporal = temporalWords.some((t) => lower.includes(t));

  const interpretation = await interpretCapture(input.rawText, planetNames);

  if (interpretation.needs_clarification) {
    const captureId = randomUUID();
    db.prepare(
      `INSERT INTO captures (id, raw_text, source, clarification_asked, clarification_text)
       VALUES (?, ?, ?, 1, ?)`,
    ).run(
      captureId,
      input.rawText,
      input.source,
      interpretation.clarification_question ?? null,
    );
    const capture = db
      .prepare("SELECT * FROM captures WHERE id = ?")
      .get(captureId) as Capture;
    return {
      capture,
      planet: null,
      needsClarification: true,
      clarificationQuestion: interpretation.clarification_question,
      evolved: false,
    };
  }

  // Process note content per source type
  let noteTitle = input.title ?? null;
  let noteText = interpretation.content;

  if (
    input.source === "text" ||
    input.source === "clipboard" ||
    input.source === "share"
  ) {
    const processed = await processNoteContent(input.rawText, input.source);
    noteText = processed.text;
    noteTitle = processed.title ?? noteTitle;
  }

  let noteEmbedding: Awaited<ReturnType<typeof generateEmbedding>> = {
    values: [],
    model: "",
    dimensions: 0,
  };
  let centroids: Map<string, number[]> | null = null;

  if (planets.length > 0) {
    noteEmbedding = await generateEmbedding(noteText);
    centroids = computePlanetCentroids();
  }

  let planet: Planet | null = null;
  let evolved = false;

  if (planets.length === 0) {
    planet = createPlanet(interpretation.planet_hint ?? "Primo Mondo", false);
  } else {
    const match =
      noteEmbedding.values.length > 0
        ? findBestPlanetByEmbedding(noteEmbedding.values, centroids, planets)
        : null;
    if (match) {
      planet = match.planet;
    } else {
      // fallback: assegna al primo pianeta (se embedding non disponibile)
      planet = planets[0];
    }
  }

  const noteId = randomUUID();

  // Process intent before transaction
  let processedIntent: Awaited<ReturnType<typeof processIntentText>> | null =
    null;
  if (interpretation.type === "intent" || hasTemporal) {
    processedIntent = await processIntentText(input.rawText);
  }

  if (planet) {
    let captureId = randomUUID();

    const insertAll = db.transaction(() => {
      db.prepare(
        `INSERT INTO notes (id, planet_id, text, title, original_tags, embedding, etere_indexed, source, image_url, ocr_text)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      ).run(
        noteId,
        planet.id,
        noteText,
        noteTitle,
        input.tags ? JSON.stringify(input.tags) : null,
        JSON.stringify(noteEmbedding.values),
        "capture",
        input.imageUrl ?? null,
        input.ocrText ?? null,
      );

      db.prepare(
        `INSERT INTO captures (id, raw_text, audio_transcript, source, planet_id, note_id, interpreted_type, interpreted_content)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        captureId,
        input.rawText,
        input.audioTranscript ?? null,
        input.source,
        planet.id,
        noteId,
        interpretation.type,
        noteText,
      );

      if (processedIntent) {
        db.prepare(
          `INSERT INTO intents (id, planet_id, text, urgency, event_date, event_summary, source_capture_id)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          randomUUID(),
          planet.id,
          processedIntent.cleaned_text,
          processedIntent.urgency,
          processedIntent.event_date ?? null,
          processedIntent.event_summary ?? null,
          captureId,
        );
      }

      incrementPlanetMass(planet.id);
    });

    insertAll();
    invalidateCentroidsCache();

    const updatedPlanet = { ...planet, mass: planet.mass + 1 };
    const evolvedPlanet = checkEvolution(updatedPlanet);
    evolved = evolvedPlanet.stage !== planet.stage;
    planet = evolvedPlanet;

    const capture = db
      .prepare("SELECT * FROM captures WHERE id = ?")
      .get(captureId) as Capture;
    return { capture, planet, needsClarification: false, evolved };
  } else {
    // No planet — wrap in transaction too
    let captureId = randomUUID();

    const insertAll = db.transaction(() => {
      db.prepare(
        `INSERT INTO notes (id, planet_id, text, title, original_tags, embedding, etere_indexed, source, image_url, ocr_text)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      ).run(
        noteId,
        null,
        noteText,
        noteTitle,
        input.tags ? JSON.stringify(input.tags) : null,
        JSON.stringify(noteEmbedding.values),
        "capture",
        input.imageUrl ?? null,
        input.ocrText ?? null,
      );

      db.prepare(
        `INSERT INTO captures (id, raw_text, audio_transcript, source, planet_id, note_id, interpreted_type, interpreted_content)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        captureId,
        input.rawText,
        input.audioTranscript ?? null,
        input.source,
        null,
        noteId,
        interpretation.type,
        noteText,
      );
    });

    insertAll();
    invalidateCentroidsCache();

    const capture = db
      .prepare("SELECT * FROM captures WHERE id = ?")
      .get(captureId) as Capture;
    return { capture, planet: null, needsClarification: false, evolved: false };
  }
}
