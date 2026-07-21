import { describe, it, expect, vi } from "vitest";
import {
  generatePlanetGenome,
  buildPlanetImagePrompt,
} from "../src/agents/genome.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: vi.fn(function () {
    return { chat: { completions: { create: mockCreate } } };
  }),
}));

const mockResponse = {
  planet_name: "Velthar",
  personality_profile: {
    dominant_themes: ["creatività", "musica", "sperimentazione"],
    energy_type: "caotica_notturna",
    emotional_tone: "intenso_gioioso",
    corpus_entropy: 0.78,
  },
  visual_dna: {
    palette: {
      primary: "#1a0a4e",
      secondary: "#3a2a8e",
      accent: "#7a5aee",
      glow: "#b09aff",
    },
    planet_type: "gaseous",
    surface_features: ["bande_atmosferiche_viola", "grande_vortice_luminoso"],
    atmosphere_color: "#c0a8ff",
    ring_system: true,
    moon_count: 2,
    luminosity: 0.8,
    animation_style: "atmospheric_pulse",
  },
};

describe("GenomeAgent", () => {
  it("generates a planet genome from notes", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify(mockResponse) } }],
    } as any);

    const genome = await generatePlanetGenome("planet-id", [
      "note su musica",
      "idee creative",
    ]);
    expect(genome.visual_dna.planet_type).toBeDefined();
    expect(genome.generation_params.base_seed).toBeTypeOf("number");
    expect(genome.visual_dna.palette.primary).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("builds a valid image prompt", () => {
    const genome = {
      ...mockResponse,
      planet_id: "test",
      generation_params: {
        replicate_model: "test",
        base_seed: 123,
        style_tokens: ["isometric pixel art planet"],
        negative_tokens: ["realistic"],
      },
    } as any;
    const prompt = buildPlanetImagePrompt(genome, "PIANETA");
    expect(prompt).toContain("isometric");
    expect(prompt).toContain("pixel art");
    expect(prompt).toContain("PIANETA");
  });
});
