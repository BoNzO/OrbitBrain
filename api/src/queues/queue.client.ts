import { Queue, Worker } from "bullmq";
import { config } from "../config.js";
import { log } from "../services/logger.js";
import type { PlanetEvolutionJob } from "../types.js";

const connection = { url: config.redis.url };
let _queue: Queue<PlanetEvolutionJob> | null = null;

export function getEvolutionQueue(): Queue<PlanetEvolutionJob> {
  if (!_queue) {
    _queue = new Queue<PlanetEvolutionJob>("planet-evolution", {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
        removeOnFail: { count: 10 },
      },
    });
    _queue.on("error", (err) => {
      log.error("[Evolution Queue] Redis connection error:", err);
    });
  }
  return _queue;
}

export function createEvolutionWorker(
  processor: (job: { data: PlanetEvolutionJob }) => Promise<void>,
): Worker {
  const worker = new Worker<PlanetEvolutionJob>("planet-evolution", processor, {
    connection,
    concurrency: 1,
  });
  worker.on("error", (err) => {
    log.error("[Evolution Worker] Redis connection error:", err);
  });
  worker.on("failed", (job, err) => {
    log.error(
      `[Evolution Worker] Job ${job?.id ?? "unknown"} failed after ${job?.attemptsMade ?? 0} attempts:`,
      err,
    );
  });
  return worker;
}
