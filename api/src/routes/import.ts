import type { FastifyInstance } from "fastify";
import {
  createImportSession,
  parseEnex,
  parseTxt,
  parseHtml,
  addParsedNotes,
  getImportSession,
  updateImportStatus,
} from "../services/import.service.js";
import { confirmPlanet } from "../services/planet.service.js";
import type { ImportSource } from "../types.js";

export async function importRoutes(app: FastifyInstance) {
  app.post<{
    Body: { content: string; source: ImportSource; filename?: string };
  }>("/import", async (req, reply) => {
    const { content, source } = req.body;
    if (!content) return reply.status(400).send({ error: "content required" });

    const session = createImportSession(source);

    try {
      let notes;
      if (source === "apple_notes_enex") notes = parseEnex(content);
      else if (source === "html") notes = parseHtml(content);
      else notes = parseTxt(content);

      addParsedNotes(session.id, notes);
      updateImportStatus(session.id, "parsing", {
        processed_notes: notes.length,
      });

      return reply.status(202).send({
        session_id: session.id,
        total_notes: notes.length,
        message:
          "Import avviato. Il motore semantico analizzerà le note in background.",
      });
    } catch (err) {
      updateImportStatus(session.id, "error", { error_message: String(err) });
      return reply.status(422).send({ error: String(err) });
    }
  });

  app.get<{ Params: { id: string } }>("/import/:id", async (req, reply) => {
    const session = getImportSession(req.params.id);
    return session
      ? reply.send(session)
      : reply.status(404).send({ error: "Session not found" });
  });

  app.post<{
    Params: { id: string };
    Body: { confirmed_planet_ids: string[]; rejected_planet_ids: string[] };
  }>("/import/:id/confirm", async (req, reply) => {
    const { confirmed_planet_ids, rejected_planet_ids } = req.body;
    for (const pid of confirmed_planet_ids) confirmPlanet(pid);
    updateImportStatus(req.params.id, "done", {
      planets_created: confirmed_planet_ids.length,
    });
    return reply.send({
      success: true,
      confirmed: confirmed_planet_ids.length,
    });
  });
}
