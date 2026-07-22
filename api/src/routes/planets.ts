import type { FastifyInstance } from "fastify";
import {
  getAllPlanets,
  getPlanetById,
  confirmPlanet,
  deletePlanet,
  moveNote,
  updateNote,
  deleteNote,
} from "../services/planet.service.js";
import { portaOggi } from "../services/surface.service.js";
import { getDb } from "../db/client.js";

export async function planetsRoutes(app: FastifyInstance) {
  app.get("/planets", async (_req, reply) => reply.send(getAllPlanets(false)));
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
