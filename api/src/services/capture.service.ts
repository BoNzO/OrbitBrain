import { randomUUID } from "crypto";
import { getDb } from "../db/client.js";
import { interpretCapture } from "../agents/interpretation.agent.js";
import {
  getAllPlanets,
  createPlanet,
  findBestPlanetMatch,
  incrementPlanetMass,
  checkEvolution,
} from "./planet.service.js";
import type { Capture, CaptureSource, Planet } from "../types.js";

interface ProcessCaptureInput {
  rawText: string;
  source: CaptureSource;
  audioTranscript?: string;
}

interface ProcessCaptureResult {
  capture: Capture;
  planet: Planet | null;
  needsClarification: boolean;
  clarificationQuestion?: string;
  evolved: boolean;
}

export async function processCapture(
  input: ProcessCaptureInput,
): Promise<ProcessCaptureResult> {
  const db = getDb();
  const planets = getAllPlanets(false);
  const planetNames = planets.map((p) => p.name);
  const interpretation = await interpretCapture(input.rawText, planetNames);

  if (interpretation.needs_clarification) {
    const captureId = randomUUID();
    db.prepare(
      `
      INSERT INTO captures (id, raw_text, source, clarification_asked, clarification_text)
      VALUES (?, ?, ?, 1, ?)
    `,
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

  let planet: Planet;
  if (planets.length === 0) {
    planet = createPlanet(interpretation.planet_hint ?? "Primo Mondo", false);
  } else if (interpretation.planet_hint) {
    planet =
      findBestPlanetMatch(interpretation.planet_hint, planets) ?? planets[0];
  } else {
    planet = planets[0];
  }

  const noteId = randomUUID();
  db.prepare(
    `
    INSERT INTO notes (id, planet_id, text, source)
    VALUES (?, ?, ?, ?)
  `,
  ).run(noteId, planet.id, interpretation.content, "capture");

  const captureId = randomUUID();
  db.prepare(
    `
    INSERT INTO captures (id, raw_text, audio_transcript, source, planet_id, note_id,
      interpreted_type, interpreted_content)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    captureId,
    input.rawText,
    input.audioTranscript ?? null,
    input.source,
    planet.id,
    noteId,
    interpretation.type,
    interpretation.content,
  );

  if (interpretation.type === "intent") {
    db.prepare(
      `
      INSERT INTO intents (id, planet_id, text, urgency, source_capture_id)
      VALUES (?, ?, ?, ?, ?)
    `,
    ).run(
      randomUUID(),
      planet.id,
      interpretation.content,
      interpretation.urgency ?? "indefinito",
      captureId,
    );
  }

  incrementPlanetMass(planet.id);
  const updatedPlanet = { ...planet, mass: planet.mass + 1 };
  const evolvedPlanet = checkEvolution(updatedPlanet);
  const evolved = evolvedPlanet.stage !== planet.stage;

  const capture = db
    .prepare("SELECT * FROM captures WHERE id = ?")
    .get(captureId) as Capture;
  return {
    capture,
    planet: evolvedPlanet,
    needsClarification: false,
    evolved,
  };
}
