import { Queue, Worker } from "bullmq";
import { config } from "../config.js";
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
      },
    });
    _queue.on("error", () => {});
  }
  return _queue;
}

export function createEvolutionWorker(
  processor: (job: { data: PlanetEvolutionJob }) => Promise<void>,
): Worker {
  const worker = new Worker<PlanetEvolutionJob>(
    "planet-evolution",
    processor,
    { connection, concurrency: 1 },
  );
  worker.on("error", () => {});
  return worker;
}
