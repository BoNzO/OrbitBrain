import type { FastifyInstance } from "fastify";
import { getDb } from "../db/client.js";
import { processIntentText } from "../agents/intent-processor.agent.js";
import { indexIntentById } from "../services/etere.service.js";

export async function intentsRoutes(app: FastifyInstance) {
  app.get("/intents", async (_req, reply) => {
    const db = getDb();
    const intents = db
      .prepare(
        `SELECT i.*, p.name as planet_name
         FROM intents i
         JOIN planets p ON i.planet_id = p.id
         WHERE i.status = 'open'
         ORDER BY i.event_date ASC, i.created_at DESC
         LIMIT 200`,
      )
      .all();
    return reply.send(intents);
  });

  app.patch<{ Params: { id: string }; Body: { text: string } }>(
    "/intents/:id",
    async (req, reply) => {
      const { text } = req.body;
      if (!text || typeof text !== "string") {
        return reply.status(400).send({ error: "text is required" });
      }
      const processed = await processIntentText(text);
      getDb()
        .prepare(
          "UPDATE intents SET text = ?, event_date = ?, event_summary = ?, urgency = ? WHERE id = ?",
        )
        .run(
          processed.cleaned_text,
          processed.event_date ?? null,
          processed.event_summary ?? null,
          processed.urgency,
          req.params.id,
        );
      indexIntentById(req.params.id).catch(() => {});
      return reply.send({ success: true });
    },
  );

  app.delete<{ Params: { id: string } }>("/intents/:id", async (req, reply) => {
    const db = getDb();
    const intent = db
      .prepare("SELECT vec_rowid FROM intents WHERE id = ?")
      .get(req.params.id) as { vec_rowid: number | null } | undefined;
    if (intent?.vec_rowid) {
      db.prepare("DELETE FROM intents_vec WHERE rowid = ?").run(
        intent.vec_rowid,
      );
    }
    db.prepare("UPDATE intents SET status = 'archived' WHERE id = ?").run(
      req.params.id,
    );
    return reply.send({ success: true });
  });
}
