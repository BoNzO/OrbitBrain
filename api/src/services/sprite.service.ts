import sharp from "sharp";
import fetch from "node-fetch";
import type { PlanetStage } from "../types.js";

interface FrameDimensions {
  width: number;
  height: number;
  fps: number;
}

const STAGE_DIMS: Record<string, FrameDimensions> = {
  NEBULOSA: { width: 64, height: 64, fps: 3 },
  PROTO_PIANETA: { width: 64, height: 64, fps: 4 },
  PIANETA: { width: 96, height: 96, fps: 5 },
  SISTEMA: { width: 96, height: 96, fps: 6 },
  GALASSIA: { width: 128, height: 128, fps: 7 },
};

export function getFrameDimensions(stage: PlanetStage): FrameDimensions {
  return STAGE_DIMS[stage] ?? { width: 64, height: 64, fps: 4 };
}

async function downloadImage(url: string): Promise<Buffer> {
  const res = await fetch(url);
  return Buffer.from(await res.arrayBuffer());
}

export async function assembleSpriteSheet(
  frameUrls: string[],
  stage: PlanetStage,
) {
  const dims = getFrameDimensions(stage);
  const frameBuffers = await Promise.all(
    frameUrls.map((url) =>
      downloadImage(url).then((buf) =>
        sharp(buf)
          .resize(dims.width, dims.height, {
            fit: "contain",
            background: { r: 0, g: 0, b: 0, alpha: 0 },
          })
          .toBuffer(),
      ),
    ),
  );

  const totalWidth = dims.width * frameBuffers.length;
  const composites = frameBuffers.map((buf, i) => ({
    input: buf,
    left: i * dims.width,
    top: 0,
  }));

  const spritesheet = await sharp({
    create: {
      width: totalWidth,
      height: dims.height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toBuffer();

  return {
    buffer: spritesheet,
    frameCount: frameBuffers.length,
    frameWidth: dims.width,
    frameHeight: dims.height,
    fps: dims.fps,
    totalWidth,
  };
}
