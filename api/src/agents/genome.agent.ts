import OpenAI from "openai";
import { config } from "../config.js";
import type {
  PlanetGenome,
  PlanetType,
  PlanetAnimationStyle,
  PlanetStage,
} from "../types.js";

const client = new OpenAI({
  apiKey: config.opencode.apiKey,
  baseURL: config.opencode.baseUrl,
});

const ANIMATION_MAP: Record<PlanetType, PlanetAnimationStyle> = {
  gaseous: "atmospheric_pulse",
  aquatic: "surface_shimmer",
  rocky: "slow_rotation",
  volcanic: "volcanic_activity",
  arctic: "arctic_aurora",
  desert: "desert_heatwave",
};

const THEME_TO_TYPE: Record<string, PlanetType> = {
  creativo: "gaseous",
  artistico: "gaseous",
  musicale: "gaseous",
  lavoro: "rocky",
  tecnico: "rocky",
  studio: "rocky",
  programmazione: "rocky",
  salute: "aquatic",
  benessere: "aquatic",
  sport: "aquatic",
  personale: "arctic",
  riflessione: "arctic",
  filosofia: "arctic",
  urgente: "volcanic",
  stress: "volcanic",
  caos: "volcanic",
  relax: "desert",
  ozio: "desert",
  viaggi: "desert",
};

const STYLE_TOKENS = [
  "isometric pixel art planet",
  "space background",
  "16-bit style",
  "pixel planet with atmosphere",
  "cosmic",
  "ethereal glow",
  "transparent background",
];

const NEGATIVE_TOKENS = [
  "realistic",
  "photograph",
  "3d render",
  "text",
  "watermark",
  "anime",
  "cartoon character",
  "creature",
  "animal",
];

const SYSTEM_PROMPT = `Sei un cosmografo cognitivo. Analizzi pensieri e note di un utente
e crei il DNA visivo di un pianeta che rappresenta quel Mondo mentale.

Rispondi SOLO con JSON valido:
{
  "planet_name": "nome cosmico evocativo, 1-2 sillabe (es: Velthar, Oryn, Keth)",
  "personality_profile": {
    "dominant_themes": ["tema1", "tema2", "tema3"],
    "energy_type": "descrizione energia del Mondo",
    "emotional_tone": "tono emotivo dominante",
    "corpus_entropy": 0.0-1.0
  },
  "visual_dna": {
    "palette": {
      "primary": "#hex (colore dominante superficie)",
      "secondary": "#hex",
      "accent": "#hex",
      "glow": "#hex (colore atmosfera/bioluminescenza)"
    },
    "planet_type": "rocky|gaseous|aquatic|desert|arctic|volcanic",
    "surface_features": ["feature1", "feature2"],
    "atmosphere_color": "#hex",
    "ring_system": boolean,
    "moon_count": 0-3,
    "luminosity": 0.0-1.0,
    "animation_style": "slow_rotation|surface_shimmer|atmospheric_pulse|volcanic_activity|arctic_aurora|desert_heatwave"
  }
}

Regole:
- Il nome deve sembrare cosmico, non una parola comune italiana
- planet_type deve riflettere l'energia del corpus (creativo→gaseous, lavoro→rocky, salute→aquatic)
- luminosity alta (0.8+) = Mondo molto attivo, bassa (0.2) = dormiente
- ring_system = true se il Mondo ha molti sotto-temi correlati
- moon_count = numero di sotto-temi distinti rilevati`;

function generateSeed(planetId: string): number {
  let hash = 0;
  for (let i = 0; i < planetId.length; i++) {
    hash = (hash << 5) - hash + planetId.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 999999;
}

export async function generatePlanetGenome(
  planetId: string,
  notes: string[],
): Promise<PlanetGenome> {
  const corpus = notes.slice(0, 50).join("\n").slice(0, 4000);

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Note dell'utente:\n${corpus}` },
    ],
    temperature: 0.7,
    max_tokens: 600,
  });

  const mockFallback = {
    planet_name: "Orbix",
    personality_profile: {
      dominant_themes: ["generico"],
      energy_type: "neutro",
      emotional_tone: "silenzioso",
      corpus_entropy: 0.5,
    },
    visual_dna: {
      palette: {
        primary: "#1a1a3e",
        secondary: "#2a2a6e",
        accent: "#5a5aae",
        glow: "#9a9aee",
      },
      planet_type: "rocky" as PlanetType,
      surface_features: ["crateri_lisci", "pianure_grigie"],
      atmosphere_color: "#8888cc",
      ring_system: false,
      moon_count: 0,
      luminosity: 0.5,
      animation_style: "slow_rotation" as PlanetAnimationStyle,
    },
  };
  let parsed: typeof mockFallback;

  try {
    parsed = JSON.parse(response.choices[0]?.message?.content ?? "{}");
  } catch {
    parsed = mockFallback;
  }

  const planetType = (parsed.visual_dna?.planet_type ?? "rocky") as PlanetType;
  const animStyle = ANIMATION_MAP[planetType] ?? "slow_rotation";

  return {
    planet_id: planetId,
    name: parsed.planet_name ?? "Orbix",
    personality_profile:
      parsed.personality_profile ?? mockFallback.personality_profile,
    visual_dna: {
      ...parsed.visual_dna,
      palette: parsed.visual_dna?.palette ?? mockFallback.visual_dna.palette,
      surface_features:
        parsed.visual_dna?.surface_features ??
        mockFallback.visual_dna.surface_features,
      atmosphere_color:
        parsed.visual_dna?.atmosphere_color ??
        mockFallback.visual_dna.atmosphere_color,
      ring_system: parsed.visual_dna?.ring_system ?? false,
      moon_count: parsed.visual_dna?.moon_count ?? 0,
      luminosity: parsed.visual_dna?.luminosity ?? 0.5,
      animation_style: animStyle,
    },
    generation_params: {
      replicate_model: config.replicate.modelVersion,
      base_seed: generateSeed(planetId),
      style_tokens: STYLE_TOKENS,
      negative_tokens: NEGATIVE_TOKENS,
    },
  } as PlanetGenome;
}

export function buildPlanetImagePrompt(
  genome: PlanetGenome,
  stage: PlanetStage,
): string {
  const dna = genome.visual_dna;
  const params = genome.generation_params;
  const features = dna.surface_features.join(", ");
  const rings = dna.ring_system ? "with prominent ring system" : "";
  const moons = dna.moon_count > 0 ? `${dna.moon_count} visible moons` : "";

  return [
    ...params.style_tokens,
    `${dna.planet_type} planet`,
    `color: ${dna.palette.primary} primary, ${dna.atmosphere_color} atmosphere`,
    features,
    rings,
    moons,
    `luminosity ${Math.round(dna.luminosity * 100)}%`,
    `stage: ${stage}`,
    `glow: ${dna.palette.glow}`,
  ]
    .filter(Boolean)
    .join(", ");
}
