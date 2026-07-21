import { Queue, Worker } from "bullmq";
import { config } from "../config.js";
import type { PlanetEvolutionJob } from "../types.js";

const connection = { url: config.redis.url };
export const evolutionQueue = new Queue<PlanetEvolutionJob>(
  "planet-evolution",
  { connection },
);

export function createEvolutionWorker(
  processor: (job: { data: PlanetEvolutionJob }) => Promise<void>,
): Worker {
  return new Worker<PlanetEvolutionJob>("planet-evolution", processor, {
    connection,
    concurrency: 1,
  });
}
