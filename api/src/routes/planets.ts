import type { FastifyInstance } from "fastify";
import {
  getAllPlanets,
  getPlanetById,
  createPlanet,
  confirmPlanet,
  deletePlanet,
  moveNote,
  updateNote,
  deleteNote,
} from "../services/planet.service.js";
import { portaOggi } from "../services/surface.service.js";
import { getDb } from "../db/client.js";
import { randomUUID } from "crypto";
import { processIntentText } from "../agents/intent-processor.agent.js";
import { processNoteContent } from "../agents/note-processor.agent.js";
import { interpretCapture } from "../agents/interpretation.agent.js";
import { indexIntentById, indexNote } from "../services/etere.service.js";

export async function planetsRoutes(app: FastifyInstance) {
  app.get("/planets", async (_req, reply) => reply.send(getAllPlanets(false)));
  app.post<{ Body: { name: string } }>("/planets", async (req, reply) => {
    const name = req.body?.name?.trim();
    if (!name || name.length < 2) {
      return reply
        .status(400)
        .send({ error: "name must be at least 2 characters" });
    }
    const planet = createPlanet(name, true);
    return reply.status(201).send(planet);
  });
  app.get("/planets/proposed", async (_req, reply) =>
    reply.send(getAllPlanets(false).filter((p) => !p.confirmed)),
  );
  app.get<{ Params: { id: string } }>("/planets/:id", async (req, reply) => {
    const p = getPlanetById(req.params.id);
    return p ? reply.send(p) : reply.status(404).send({ error: "Not found" });
  });
  app.delete<{ Params: { id: string } }>("/planets/:id", async (req, reply) => {
    deletePlanet(req.params.id);
    return reply.send({ success: true });
  });
  app.post<{ Params: { id: string } }>(
    "/planets/:id/confirm",
    async (req, reply) => {
      confirmPlanet(req.params.id);
      return reply.send({ success: true });
    },
  );
  app.post<{ Params: { id: string } }>(
    "/planets/:id/porta-oggi",
    async (req, reply) => {
      const ok = portaOggi(req.params.id);
      return ok
        ? reply.send({ success: true })
        : reply.status(422).send({ error: "No intents available" });
    },
  );
  app.get<{ Params: { id: string } }>(
    "/planets/:id/notes",
    async (req, reply) => {
      const db = getDb();
      const notes = db
        .prepare(
          "SELECT * FROM notes WHERE planet_id = ? ORDER BY created_at DESC LIMIT 50",
        )
        .all(req.params.id);
      return reply.send(notes);
    },
  );
  app.get<{ Params: { id: string } }>(
    "/planets/:id/intents",
    async (req, reply) => {
      const db = getDb();
      const intents = db
        .prepare(
          `SELECT * FROM intents WHERE planet_id = ? AND status = 'open' ORDER BY created_at DESC`,
        )
        .all(req.params.id);
      return reply.send(intents);
    },
  );

  app.post<{
    Params: { id: string };
    Body: { text: string; urgency?: string; event_date?: string };
  }>("/planets/:id/intents", async (req, reply) => {
    const {
      text,
      urgency: explicitUrgency,
      event_date: explicitDate,
    } = req.body;
    if (!text || typeof text !== "string") {
      return reply.status(400).send({ error: "text is required" });
    }
    const db = getDb();
    const id = randomUUID();

    const processed = await processIntentText(text);

    db.prepare(
      `INSERT INTO intents (id, planet_id, text, urgency, event_date, event_summary)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      req.params.id,
      processed.cleaned_text,
      explicitUrgency || processed.urgency || "indefinito",
      explicitDate ?? processed.event_date ?? null,
      processed.event_summary ?? null,
    );
    indexIntentById(id).catch(() => {});
    return reply.send({
      success: true,
      id,
      event_date: processed.event_date,
      event_summary: processed.event_summary,
    });
  });
  app.post<{
    Params: { id: string };
    Body: { text: string };
  }>("/planets/:id/process-input", async (req, reply) => {
    const { text } = req.body;
    if (!text || typeof text !== "string") {
      return reply.status(400).send({ error: "text is required" });
    }
    const planetId = req.params.id;
    const db = getDb();

    // Step 1: Local intent classifier (always works, no LLM)
    const lower = text.toLowerCase().trim();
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
    const hasTemporal = temporalWords.some((t) => lower.includes(t));
    const isIntent =
      !lower.endsWith("?") &&
      ([
        "compr",
        "chiam",
        "fare",
        "fat",
        "pag",
        "mand",
        "invi",
        "scriv",
        "prenot",
        "fiss",
        "organ",
        "prepar",
        "pul",
        "lav",
        "cucin",
        "legg",
        "studi",
        "fin",
        "iniz",
        "controll",
        "verific",
        "port",
        "ripar",
        "sistem",
        "ordin",
        "butt",
        "cancell",
        "elimin",
        "scaric",
        "install",
        "aggiorn",
        "contatt",
        "sentir",
        "parl",
        "ved",
        "guard",
        "cerc",
        "tro",
        "prend",
        "mett",
      ].some((v) => lower.startsWith(v)) ||
        ["devo", "bisogna", "dovrei", "ho bisogno di", "non dimenticare"].some(
          (f) => lower.includes(f),
        ) ||
        hasTemporal) &&
      (lower.length < 120 || hasTemporal);

    if (isIntent) {
      const intentId = randomUUID();
      const processed = await processIntentText(text);
      db.prepare(
        `INSERT INTO intents (id, planet_id, text, urgency, event_date, event_summary)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(
        intentId,
        planetId,
        processed.cleaned_text,
        processed.urgency,
        processed.event_date ?? null,
        processed.event_summary ?? null,
      );
      indexIntentById(intentId).catch(() => {});
      return reply.send({ type: "intent", id: intentId });
    }

    // Step 2: LLM classification (catches non-obvious intents)
    const planets = getAllPlanets(false);
    const planetNames = planets.map((p) => p.name);
    const interpretation = await interpretCapture(text, planetNames);

    if (interpretation.needs_clarification) {
      return reply.send({
        type: "ambiguous",
        clarification: interpretation.clarification_question,
      });
    }

    if (interpretation.type === "intent") {
      const intentId = randomUUID();
      const processed = await processIntentText(text);
      db.prepare(
        `INSERT INTO intents (id, planet_id, text, urgency, event_date, event_summary)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(
        intentId,
        planetId,
        processed.cleaned_text,
        processed.urgency,
        processed.event_date ?? null,
        processed.event_summary ?? null,
      );
      indexIntentById(intentId).catch(() => {});
      return reply.send({ type: "intent", id: intentId });
    }

    // Step 3: Create note
    const noteId = randomUUID();
    const processed = await processNoteContent(text, "manual");
    db.prepare(
      `INSERT INTO notes (id, planet_id, text, title, source)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(noteId, planetId, processed.text, processed.title ?? null, "manual");
    indexNote(noteId).catch(() => {});
    return reply.send({ type: "note", id: noteId });
  });

  app.patch<{
    Params: { id: string; intentId: string };
    Body: { planet_id: string };
  }>("/planets/:id/intents/:intentId/move", async (req, reply) => {
    getDb()
      .prepare("UPDATE intents SET planet_id = ? WHERE id = ?")
      .run(req.body.planet_id, req.params.intentId);
    return reply.send({ success: true });
  });

  app.patch<{
    Params: { id: string; noteId: string };
    Body: { planet_id: string };
  }>("/planets/:id/notes/:noteId/move", async (req, reply) => {
    moveNote(req.params.noteId, req.body.planet_id);
    return reply.send({ success: true });
  });

  app.patch<{
    Params: { id: string; noteId: string };
    Body: { text: string };
  }>("/planets/:id/notes/:noteId", async (req, reply) => {
    updateNote(req.params.noteId, req.body.text);
    return reply.send({ success: true });
  });

  app.delete<{
    Params: { id: string; noteId: string };
  }>("/planets/:id/notes/:noteId", async (req, reply) => {
    deleteNote(req.params.noteId);
    return reply.send({ success: true });
  });
}
