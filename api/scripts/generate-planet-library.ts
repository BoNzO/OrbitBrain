import "dotenv/config";
import { initDb, getDb } from "../src/db/client.js";
import { generatePlanetGenome } from "../src/agents/genome.agent.js";
import { generateBasePlanet } from "../src/agents/image.agent.js";
import { assembleSpriteSheet } from "../src/services/sprite.service.js";
import { uploadSprite } from "../src/services/storage.service.js";
import { randomUUID } from "crypto";

const PLANET_TYPES = [
  "rocky",
  "gaseous",
  "aquatic",
  "desert",
  "arctic",
  "volcanic",
] as const;
const PALETTE_VARIANTS = [
  { primary: "#1a0a2e", label: "deep_violet" },
  { primary: "#1a0a0a", label: "crimson" },
  { primary: "#0a1a0a", label: "emerald" },
  { primary: "#0a0a2e", label: "midnight_blue" },
  { primary: "#1a1a0a", label: "amber" },
];

async function run() {
  initDb();
  const db = getDb();
  console.log("Generating Planet Library (30 planets)...\n");

  for (const type of PLANET_TYPES) {
    for (const palette of PALETTE_VARIANTS) {
      const fakeId = randomUUID();
      try {
        const genome = await generatePlanetGenome(fakeId, [
          `pensieri di un pianeta ${type}`,
        ]);
        genome.visual_dna.planet_type =
          type as (typeof genome.visual_dna)["planet_type"];
        genome.visual_dna.palette.primary = palette.primary;

        const frameUrls = await generateBasePlanet(genome, "NEBULOSA");
        const { buffer, frameCount, frameWidth, frameHeight } =
          await assembleSpriteSheet(frameUrls, "NEBULOSA");
        const key = `library/planet_${type}_${palette.label}`;
        const [ssUrl, anchorUrl] = await Promise.all([
          uploadSprite(buffer, `${key}_sheet.png`),
          uploadSprite(
            Buffer.from(
              await fetch(frameUrls[0]).then((r) => r.arrayBuffer()),
            ),
            `${key}_anchor.png`,
          ),
        ]);

        db.prepare(
          `INSERT OR REPLACE INTO planet_library (id, planet_type, palette_primary, spritesheet_url, anchor_url, frame_count, frame_width, frame_height) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          randomUUID(),
          type,
          palette.primary,
          ssUrl,
          anchorUrl,
          frameCount,
          frameWidth,
          frameHeight,
        );

        console.log(`  ✓ ${type}/${palette.label}`);
        await new Promise((r) => setTimeout(r, 3000));
      } catch (err) {
        console.error(`  ✗ ${type}/${palette.label}: ${err}`);
      }
    }
  }
  console.log("\nDone.");
  process.exit(0);
}
run();
