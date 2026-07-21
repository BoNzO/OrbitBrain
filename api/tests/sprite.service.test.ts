import { describe, it, expect, vi } from "vitest";
import {
  getFrameDimensions,
  assembleSpriteSheet,
} from "../src/services/sprite.service.js";

vi.mock("sharp", () => ({
  default: vi.fn().mockImplementation(() => ({
    resize: vi.fn().mockReturnThis(),
    toBuffer: vi.fn().mockResolvedValue(Buffer.from("img")),
    composite: vi.fn().mockReturnThis(),
    png: vi.fn().mockReturnThis(),
  })),
}));
vi.mock("node-fetch", () => ({
  default: vi
    .fn()
    .mockResolvedValue({ arrayBuffer: async () => new ArrayBuffer(100) }),
}));

describe("SpriteService", () => {
  it("returns correct dimensions per stage", () => {
    expect(getFrameDimensions("NEBULOSA").width).toBe(64);
    expect(getFrameDimensions("PIANETA").width).toBe(96);
    expect(getFrameDimensions("GALASSIA").width).toBe(128);
  });

  it("assembles spritesheet from URLs", async () => {
    const urls = [
      "https://a.com/1.png",
      "https://a.com/2.png",
      "https://a.com/3.png",
      "https://a.com/4.png",
    ];
    const result = await assembleSpriteSheet(urls, "PIANETA");
    expect(result.frameCount).toBe(4);
    expect(result.frameWidth).toBe(96);
  });
});
