import type { FastifyInstance } from "fastify";
import {
  getEngineStatus,
  runFullCycle,
} from "../services/semantic-engine.service.js";
import {
  getMergeProposals,
  getSplitProposals,
  acceptMerge,
  rejectMerge,
  acceptSplit,
  rejectSplit,
} from "../services/planet-manager.service.js";
import {
  getUnsurfacedInsights,
  markInsightSeen,
} from "../services/reasoning.service.js";
import { getEtereStats, searchEtere } from "../services/etere.service.js";

export async function semanticEngineRoutes(app: FastifyInstance) {
  app.get("/engine/status", async (_req, reply) =>
    reply.send(getEngineStatus()),
  );

  app.post("/engine/run", async (_req, reply) => {
    runFullCycle().catch(console.error);
    return reply.send({ message: "Engine cycle triggered" });
  });

  app.get("/etere/stats", async (_req, reply) => reply.send(getEtereStats()));

  app.post<{ Body: { query: string; limit?: number; planet_id?: string } }>(
    "/etere/search",
    async (req, reply) => {
      const { query, limit, planet_id } = req.body;
      if (!query || typeof query !== "string") {
        return reply.status(400).send({ error: "query is required" });
      }
      const results = await searchEtere(query, {
        limit,
        planetId: planet_id,
      });
      return reply.send({ results, count: results.length });
    },
  );

  app.get("/insights", async (_req, reply) =>
    reply.send(getUnsurfacedInsights()),
  );
  app.post<{ Params: { id: string } }>(
    "/insights/:id/seen",
    async (req, reply) => {
      markInsightSeen(req.params.id);
      return reply.send({ success: true });
    },
  );

  app.get("/planets/proposals/merge", async (_req, reply) =>
    reply.send(getMergeProposals()),
  );
  app.post<{ Params: { id: string } }>(
    "/planets/proposals/merge/:id/accept",
    async (req, reply) => {
      acceptMerge(req.params.id);
      return reply.send({ success: true });
    },
  );
  app.post<{ Params: { id: string } }>(
    "/planets/proposals/merge/:id/reject",
    async (req, reply) => {
      rejectMerge(req.params.id);
      return reply.send({ success: true });
    },
  );

  app.get("/planets/proposals/split", async (_req, reply) =>
    reply.send(getSplitProposals()),
  );
  app.post<{ Params: { id: string } }>(
    "/planets/proposals/split/:id/accept",
    async (req, reply) => {
      acceptSplit(req.params.id);
      return reply.send({ success: true });
    },
  );
  app.post<{ Params: { id: string } }>(
    "/planets/proposals/split/:id/reject",
    async (req, reply) => {
      rejectSplit(req.params.id);
      return reply.send({ success: true });
    },
  );
}
