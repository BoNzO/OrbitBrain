import Fastify from "fastify";
import cors from "@fastify/cors";
import "dotenv/config";
import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { initDb } from "./db/client.js";
import { config } from "./config.js";
import { capturesRoutes } from "./routes/captures.js";
import { planetsRoutes } from "./routes/planets.js";
import { surfaceRoutes } from "./routes/surface.js";
import { importRoutes } from "./routes/import.js";
import { semanticEngineRoutes } from "./routes/semantic-engine.js";
import { intentsRoutes } from "./routes/intents.js";
import { createEvolutionWorker } from "./queues/queue.client.js";
import { processEvolutionJob } from "./queues/evolution.worker.js";
import { runFullCycle } from "./services/semantic-engine.service.js";
import { indexPendingNotes } from "./services/etere.service.js";
import { log } from "./services/logger.js";
import { initOcr } from "./services/ocr.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = join(__dirname, "public", "uploads");

const app = Fastify({ logger: true });
await app.register(cors, {
  origin: true,
  strictPreflight: false,
  methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE"],
});
await app.register(capturesRoutes);
await app.register(planetsRoutes);
await app.register(surfaceRoutes);
await app.register(importRoutes);
await app.register(semanticEngineRoutes);
await app.register(intentsRoutes);
app.get("/health", async () => ({ status: "ok", version: "0.1.0" }));
app.get("/uploads/*", async (req, reply) => {
  const filename = (req.params as any)["*"];
  const filepath = join(UPLOADS_DIR, filename);
  if (!existsSync(filepath))
    return reply.status(404).send({ error: "Not found" });
  const ext = filename.split(".").pop()?.toLowerCase() ?? "png";
  const mime: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    avif: "image/avif",
  };
  try {
    const data = readFileSync(filepath);
    return reply.type(mime[ext] ?? "image/png").send(data);
  } catch {
    return reply.status(404).send({ error: "Not found" });
  }
});

initDb(config.db.path);

// Pre-carica OCR (Tesseract) in background
initOcr().catch((err) => log.error("Server: OCR init error", err));

const opencodeModel = config.opencode.model;
log.info(`Server: Avvio su :${config.port}, LLM model=${opencodeModel}`);

if (config.nodeEnv !== "test") {
  const worker = createEvolutionWorker(async (job) =>
    processEvolutionJob(job.data),
  );
  worker.on("completed", (j) => console.log(`[Worker] ${j.id} done`));
  worker.on("failed", (j, err) =>
    console.error(`[Worker] ${j?.id} failed:`, err),
  );
}

function scheduleNightlyEngine() {
  const runAt5am = async () => {
    if (new Date().getHours() === 5) {
      console.log("[Scheduler] Nightly engine cycle...");
      await runFullCycle();
    }
  };
  setInterval(runAt5am, 60 * 60 * 1000);
  console.log("[Scheduler] Nightly engine scheduled");
}

if (config.nodeEnv !== "test") {
  scheduleNightlyEngine();
  // Initial indexing for pending notes (background, non-blocking)
  indexPendingNotes(50)
    .then((n) => {
      if (n > 0) log.info(`[Etere] Indexed ${n} pending notes at startup`);
    })
    .catch(() => {});
}

try {
  await app.listen({ port: config.port, host: "0.0.0.0" });
  console.log(`MIRROR API on port ${config.port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
