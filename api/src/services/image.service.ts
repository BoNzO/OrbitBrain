import fetch from "node-fetch";
import { getDb } from "../db/client.js";
import { generateBasePlanet, evolvePlanet } from "../agents/image.agent.js";
import { assembleSpriteSheet } from "./sprite.service.js";
import { uploadSprite } from "./storage.service.js";
import type { PlanetGenome, PlanetStage } from "../types.js";

function getPlanetFromLibrary(
  planetType: string,
): { spritesheetUrl: string; anchorUrl: string } | null {
  const db = getDb();
  const item = db
    .prepare(
      "SELECT * FROM planet_library WHERE planet_type = ? ORDER BY RANDOM() LIMIT 1",
    )
    .get(planetType) as { spritesheet_url: string; anchor_url: string } | null;
  if (!item) return null;
  return { spritesheetUrl: item.spritesheet_url, anchorUrl: item.anchor_url };
}

export async function generateStageSprite(
  genome: PlanetGenome,
  stage: PlanetStage,
  anchorImageUrl?: string,
) {
  const db = getDb();
  let frameUrls: string[];

  if (stage === "NEBULOSA") {
    const library = getPlanetFromLibrary(genome.visual_dna.planet_type);
    if (library) {
      const sprites = JSON.parse(
        (
          db
            .prepare("SELECT stage_sprites FROM planets WHERE id = ?")
            .get(genome.planet_id) as { stage_sprites: string }
        )?.stage_sprites ?? "{}",
      );
      sprites["NEBULOSA"] = {
        spritesheet_url: library.spritesheetUrl,
        anchor_url: library.anchorUrl,
        frame_count: 4,
        frame_width: 64,
        frame_height: 64,
        animation_fps: 3,
      };
      db.prepare("UPDATE planets SET stage_sprites = ? WHERE id = ?").run(
        JSON.stringify(sprites),
        genome.planet_id,
      );
      return {
        spritesheet_url: library.spritesheetUrl,
        anchor_url: library.anchorUrl,
      };
    }
    frameUrls = await generateBasePlanet(genome, stage);
  } else {
    if (!anchorImageUrl)
      throw new Error("anchorImageUrl required for non-NEBULOSA stages");
    frameUrls = await evolvePlanet(genome, stage, anchorImageUrl);
  }

  const { buffer, frameCount, frameWidth, frameHeight, fps } =
    await assembleSpriteSheet(frameUrls, stage);
  const baseKey = `planets/${genome.planet_id}/${stage.toLowerCase()}`;
  const anchorBuffer = Buffer.from(
    await fetch(frameUrls[0]).then(async (r) => {
      const buf = await r.arrayBuffer();
      return Buffer.from(buf);
    }),
  );

  const [spritesheetUrl, anchorUrl] = await Promise.all([
    uploadSprite(buffer, `${baseKey}_sheet.png`),
    uploadSprite(anchorBuffer, `${baseKey}_anchor.png`),
  ]);

  const existing = db
    .prepare("SELECT stage_sprites FROM planets WHERE id = ?")
    .get(genome.planet_id) as { stage_sprites: string } | null;
  const sprites = JSON.parse(existing?.stage_sprites ?? "{}");
  sprites[stage] = {
    spritesheet_url: spritesheetUrl,
    anchor_url: anchorUrl,
    frame_count: frameCount,
    frame_width: frameWidth,
    frame_height: frameHeight,
    animation_fps: fps,
  };
  db.prepare(
    "UPDATE planets SET stage_sprites = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(JSON.stringify(sprites), genome.planet_id);

  return {
    spritesheet_url: spritesheetUrl,
    anchor_url: anchorUrl,
    frame_count: frameCount,
    frame_width: frameWidth,
    frame_height: frameHeight,
    animation_fps: fps,
  };
}
