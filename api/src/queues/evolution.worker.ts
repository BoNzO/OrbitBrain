import { getDb } from "../db/client.js";
import { generatePlanetGenome } from "../agents/genome.agent.js";
import { generateStageSprite } from "../services/image.service.js";
import type { PlanetEvolutionJob } from "../types.js";

export async function processEvolutionJob(
  job: PlanetEvolutionJob,
): Promise<void> {
  const db = getDb();

  const notes = db
    .prepare(
      "SELECT text FROM notes WHERE planet_id = ? ORDER BY created_at DESC LIMIT 50",
    )
    .all(job.planet_id) as { text: string }[];
  const noteTexts = notes.map((n) => n.text);

  const existing = db
    .prepare("SELECT genome FROM planets WHERE id = ?")
    .get(job.planet_id) as { genome: string | null };
  let genome = existing?.genome ? JSON.parse(existing.genome) : null;

  if (!genome) {
    genome = await generatePlanetGenome(job.planet_id, noteTexts);
    db.prepare(
      "UPDATE planets SET genome = ?, name = ?, updated_at = datetime('now') WHERE id = ?",
    ).run(JSON.stringify(genome), genome.name, job.planet_id);
  }

  const spritesRow = db
    .prepare("SELECT stage_sprites FROM planets WHERE id = ?")
    .get(job.planet_id) as { stage_sprites: string };
  const sprites = JSON.parse(spritesRow?.stage_sprites ?? "{}");
  const anchorUrl = sprites[job.from_stage]?.anchor_url;

  await generateStageSprite(genome, job.to_stage, anchorUrl);
  console.log(
    `[Evolution] ${genome.name}: ${job.from_stage} → ${job.to_stage}`,
  );
}
