import type { FastifyInstance } from "fastify";
import { processCapture } from "../services/capture.service.js";
import type { CaptureSource } from "../types.js";

export async function capturesRoutes(app: FastifyInstance) {
  app.post<{
    Body: {
      rawText: string;
      source?: CaptureSource;
      audioTranscript?: string;
    };
  }>("/captures", async (req, reply) => {
    const { rawText, source = "text", audioTranscript } = req.body;
    if (!rawText?.trim())
      return reply.status(400).send({ error: "rawText required" });
    const result = await processCapture({ rawText, source, audioTranscript });
    return reply.status(201).send(result);
  });
}
