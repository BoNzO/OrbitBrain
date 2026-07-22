import type { FastifyInstance } from "fastify";
import { processCapture } from "../services/capture.service.js";
import {
  analyzeImage,
  analyzeUrl,
  isStructuredContent,
} from "../agents/multimodal.agent.js";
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

    const analysis = await analyzeImage(imageBase64, mimeType);

    if (!isStructuredContent(analysis.content_type, analysis.confidence)) {
      return reply.status(200).send({
        skipped: true,
        reason: "no_structured_content",
        content_type: analysis.content_type,
      });
    }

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

    const text = analysis.description || analysis.extracted_text || url;
    const enrichedText = text === url ? url : `${text}\n\n${url}`;

    const result = await processCapture({
      rawText: enrichedText,
      source: "link",
      title: analysis.title || undefined,
      tags: analysis.tags,
    });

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
