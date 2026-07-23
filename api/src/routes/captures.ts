import type { FastifyInstance } from "fastify";
import { processCapture } from "../services/capture.service.js";
import {
  analyzeImage,
  analyzeUrl,
  isStructuredContent,
} from "../agents/multimodal.agent.js";
import { log } from "../services/logger.js";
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

  app.post<{
    Body: {
      imageBase64: string;
      mimeType: string;
      source: "screenshot" | "camera_roll" | "share";
    };
  }>("/captures/image", async (request, reply) => {
    const { imageBase64, mimeType, source } = request.body;

    if (!imageBase64) {
      return reply.status(400).send({ error: "imageBase64 is required" });
    }

    log.info(`POST /captures/image: ${mimeType}, source=${source}`);
    const analysis = await analyzeImage(imageBase64, mimeType);

    if (!isStructuredContent(analysis.content_type, analysis.confidence)) {
      log.info(
        `POST /captures/image: SKIPPED — type=${analysis.content_type}, conf=${analysis.confidence}`,
      );
      return reply.status(200).send({
        skipped: true,
        reason: "no_structured_content",
        content_type: analysis.content_type,
        confidence: analysis.confidence,
      });
    }

    log.info(
      `POST /captures/image: OK — text="${analysis.extracted_text.slice(0, 80)}"`,
    );
    const result = await processCapture({
      rawText: analysis.extracted_text,
      source,
    });

    return reply.status(201).send({
      ...result,
      analysis: {
        content_type: analysis.content_type,
        confidence: analysis.confidence,
        intent_hint: analysis.intent_hint,
      },
    });
  });

  app.post<{
    Body: { url: string; title?: string };
  }>("/captures/url", async (request, reply) => {
    const { url } = request.body;

    if (!url?.startsWith("http")) {
      return reply.status(400).send({ error: "Valid URL required" });
    }

    const analysis = await analyzeUrl(url);

    const hasContent =
      analysis.description &&
      analysis.description !== url &&
      analysis.description.length > 5;
    const rawText = hasContent
      ? `${analysis.description}${analysis.title ? ` (${analysis.title})` : ""}\n\n${url}`
      : url;

    const result = await processCapture({
      rawText,
      source: "link",
      title: analysis.title || undefined,
      tags: analysis.tags,
    });

    // Se l'analisi ha prodotto una descrizione, sovrascrivi il testo della nota
    if (hasContent && result.planet?.id) {
      const { getDb } = await import("../db/client.js");
      const noteText = `${analysis.description}\n\n${url}`;
      getDb()
        .prepare("UPDATE notes SET text = ? WHERE id = ?")
        .run(noteText, (result as any).capture?.note_id);
    }

    return reply.status(201).send({
      ...result,
      analysis: {
        content_type: analysis.content_type,
        source_url: url,
        title: analysis.title,
        description: analysis.description,
      },
    });
  });
}
