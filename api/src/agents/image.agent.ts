import { config } from "../config.js";
import { buildPlanetImagePrompt } from "./genome.agent.js";
import type { PlanetGenome, PlanetStage } from "../types.js";

const REPLICATE_API_URL = "https://api.replicate.com/v1/predictions";
const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 30;

const STAGE_EVOLUTIONS: Record<string, string> = {
  PROTO_PIANETA:
    "forming planet, protoplanetary disk visible, unstable surface",
  PIANETA: "fully formed planet, stable atmosphere, defined surface features",
  SISTEMA: "mature planet with multiple visible moons, rich surface detail",
  GALASSIA:
    "ancient massive planet, complex atmospheric layers, iconic cosmic presence",
};

async function pollPrediction(id: string): Promise<string[]> {
  for (let i = 0; i < MAX_POLLS; i++) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const res = await fetch(`${REPLICATE_API_URL}/${id}`, {
      headers: { Authorization: `Token ${config.replicate.apiKey}` },
    });
    const data = (await res.json()) as {
      status: string;
      output?: string[];
      error?: string;
    };
    if (data.status === "succeeded") return data.output ?? [];
    if (data.status === "failed")
      throw new Error(`Replicate failed: ${data.error}`);
  }
  throw new Error("Replicate polling timeout");
}

async function callReplicate(body: Record<string, unknown>): Promise<string[]> {
  const res = await fetch(REPLICATE_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Token ${config.replicate.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      version: config.replicate.modelVersion,
      input: body,
    }),
  });
  if (!res.ok) throw new Error(`Replicate error: ${res.status}`);
  const pred = (await res.json()) as {
    id: string;
    status: string;
    output?: string[];
  };
  if (pred.status === "succeeded") return pred.output ?? [];
  return pollPrediction(pred.id);
}

export async function generateBasePlanet(
  genome: PlanetGenome,
  stage: PlanetStage,
): Promise<string[]> {
  const prompt = buildPlanetImagePrompt(genome, stage);
  return callReplicate({
    prompt,
    negative_prompt: genome.generation_params.negative_tokens.join(", "),
    seed: genome.generation_params.base_seed,
    num_outputs: 4,
    width: 512,
    height: 512,
    guidance_scale: 7.5,
    num_inference_steps: 30,
  });
}

export async function evolvePlanet(
  genome: PlanetGenome,
  toStage: PlanetStage,
  anchorImageUrl: string,
): Promise<string[]> {
  const basePrompt = buildPlanetImagePrompt(genome, toStage);
  const evolutionAddition = STAGE_EVOLUTIONS[toStage] ?? "";
  const fullPrompt = `${basePrompt}, ${evolutionAddition}, maintain same color palette and planet identity`;

  return callReplicate({
    prompt: fullPrompt,
    negative_prompt: genome.generation_params.negative_tokens.join(", "),
    image: anchorImageUrl,
    prompt_strength: 0.45,
    seed:
      genome.generation_params.base_seed +
      Object.keys(STAGE_EVOLUTIONS).indexOf(toStage) +
      1,
    num_outputs: 4,
    width: 512,
    height: 512,
    guidance_scale: 7.5,
    num_inference_steps: 30,
  });
}
