import type { FastifyInstance } from "fastify";
import {
  getTodaySurface,
  generateDailySurface,
  snoozeIntent,
  completeIntent,
} from "../services/surface.service.js";
import { getDb } from "../db/client.js";

export async function surfaceRoutes(app: FastifyInstance) {
  app.get("/surface/today", async (_req, reply) => {
    const surface = getTodaySurface() ?? (await generateDailySurface());
    return reply.send(surface);
  });
  app.post("/surface/generate", async (_req, reply) =>
    reply.send(await generateDailySurface()),
  );
  app.post<{ Params: { id: string } }>(
    "/surface/intents/:id/snooze",
    async (req, reply) => {
      snoozeIntent(req.params.id);
      return reply.send({ success: true });
    },
  );
  app.post<{ Params: { id: string } }>(
    "/surface/intents/:id/complete",
    async (req, reply) => {
      completeIntent(req.params.id);
      return reply.send({ success: true });
    },
  );
  app.post<{
    Params: { surfaceId: string };
    Body: { feedback: string };
  }>("/surface/:surfaceId/feedback", async (req, reply) => {
    getDb()
      .prepare("UPDATE daily_surfaces SET feedback = ? WHERE id = ?")
      .run(req.body.feedback, req.params.surfaceId);
    return reply.send({ success: true });
  });
}
