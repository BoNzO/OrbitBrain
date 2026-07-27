import type { FastifyInstance } from "fastify";
import { writeFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import { processCapture } from "../services/capture.service.js";
import { analyzeImage, analyzeUrl } from "../agents/multimodal.agent.js";
import { ocrExtractText } from "../services/ocr.js";
import { uploadCaptureImage } from "../services/storage.service.js";
import { getClient } from "../agents/client.js";
import { config } from "../config.js";
import { log } from "../services/logger.js";
import type { CaptureSource } from "../types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = join(__dirname, "..", "public", "uploads");

function saveImageLocally(base64: string, mimeType: string): string {
  if (!existsSync(UPLOADS_DIR)) mkdirSync(UPLOADS_DIR, { recursive: true });
  const ext = mimeType.split("/")[1] || "png";
  const filename = `${randomUUID()}.${ext}`;
  const buffer = Buffer.from(base64, "base64");
  writeFileSync(join(UPLOADS_DIR, filename), buffer);
  return `http://localhost:${config.port}/uploads/${filename}`;
}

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

    // Size limit: reject images larger than 20MB (base64 ~27% overhead)
    const imgSize = Math.round((imageBase64.length * 0.75) / (1024 * 1024));
    if (imgSize > 20) {
      return reply.status(413).send({ error: "Image too large (max 20MB)" });
    }

    log.info(`POST /captures/image: ${mimeType}, ${imgSize}MB`);

    // 1. Save image — try R2, fallback to local
    let imageUrl: string | null = null;
    try {
      imageUrl = await uploadCaptureImage(imageBase64, mimeType);
    } catch (err) {
      log.warn("Failed to upload image to R2, saving locally", err);
      try {
        imageUrl = saveImageLocally(imageBase64, mimeType);
      } catch (localErr) {
        log.warn("Failed to save image locally", localErr);
      }
    }

    // 2. Analyze image — try multimodal LLM
    const analysis = await analyzeImage(imageBase64, mimeType);
    let rawText = analysis.description?.trim() || "";

    // 3. Always try OCR for hidden text indexing (background, best-effort)
    let ocrText = "";
    try {
      const ocrResult = await ocrExtractText(imageBase64);
      if (ocrResult) ocrText = ocrResult;
    } catch {
      // OCR fallback silently
    }

    // 4. Skip if still empty (no multimodal description, no OCR)
    if (!rawText && !ocrText) {
      log.info(`POST /captures/image: SKIPPED — empty analysis`);
      return reply.status(200).send({
        skipped: true,
        reason: "analysis_failed",
        image_url: imageUrl,
      });
    }

    log.info(`POST /captures/image: OK — desc="${rawText.slice(0, 100)}"`);
    const result = await processCapture({
      rawText,
      source,
      imageUrl,
      ocrText: ocrText || undefined,
    });

    return reply.status(201).send({
      ...result,
      image_url: imageUrl,
      analysis: {
        content_type: analysis.content_type,
        confidence: analysis.confidence,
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
