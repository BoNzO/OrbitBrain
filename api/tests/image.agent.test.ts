import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateBasePlanet, evolvePlanet } from "../src/agents/image.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: vi.fn(function () {
    return { chat: { completions: { create: mockCreate } } };
  }),
}));

const mockGenome = {
  planet_id: "test",
  name: "Velthar",
  visual_dna: {
    palette: {
      primary: "#1a0a4e",
      secondary: "#3a2a8e",
      accent: "#7a5aee",
      glow: "#b09aff",
    },
    planet_type: "gaseous",
    surface_features: ["bande_viola"],
    atmosphere_color: "#c0a8ff",
    ring_system: true,
    moon_count: 1,
    luminosity: 0.8,
    animation_style: "atmospheric_pulse",
  },
  personality_profile: {
    dominant_themes: ["musica"],
    energy_type: "caotica",
    emotional_tone: "intenso",
    corpus_entropy: 0.7,
  },
  generation_params: {
    replicate_model: "test-model",
    base_seed: 12345,
    style_tokens: ["isometric pixel art planet"],
    negative_tokens: ["realistic"],
  },
} as any;

describe("ImageAgent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn());
  });

  it("calls Replicate and returns URLs", async () => {
    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: "pred-1", status: "starting" }),
    } as Response);
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: "succeeded",
        output: ["https://test.com/planet.png"],
      }),
    } as Response);

    const urls = await generateBasePlanet(mockGenome, "PIANETA");
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("https://");
  });
});
