import OpenAI from "openai";
import { config } from "../config.js";
import type { ClusterResult } from "../types.js";

const client = new OpenAI({
  apiKey: config.opencode.apiKey,
  baseURL: config.opencode.baseUrl,
});

const CLUSTER_PROMPT = `Sei un analista cognitivo. Analizzi un corpus di note e identifichi i temi emergenti.

Rispondi SOLO con JSON:
{
  "clusters": [
    {
      "cluster_id": "c1",
      "theme": "descrizione tema in 3-5 parole",
      "note_ids": ["id1", "id2", ...],
      "representative_notes": ["nota più rappresentativa del cluster"],
      "coherence_score": 0.0-1.0
    }
  ]
}

Regole:
- Ogni cluster deve avere almeno 3 note
- Un cluster deve avere coherence_score > 0.6 per essere valido
- Le note non assegnabili a nessun cluster vanno in un cluster "generico"
- Max 8 cluster per corpus
- I temi devono essere concreti, non astratti (es. "produttività lavoro" non "cose da fare")`;

const MERGE_PROMPT = `Sei un analista cognitivo. Valuta se due pianeti cognitivi dovrebbero essere fusi.

Rispondi SOLO con JSON:
{
  "should_merge": boolean,
  "reason": "spiegazione breve",
  "similarity": 0.0-1.0
}

Considera la fusione se:
- I temi si sovrappongono sostanzialmente (>80%)
- Le note dei due pianeti potrebbero coesistere senza confusione
- Il corpus risultante avrebbe coerenza semantica alta`;

const SPLIT_PROMPT = `Sei un analista cognitivo. Valuta se un pianeta cognitivo dovrebbe essere diviso in due.

Rispondi SOLO con JSON:
{
  "should_split": boolean,
  "reason": "spiegazione breve",
  "cluster_a": { "name": "nome cluster A", "theme": "tema", "note_ids": [] },
  "cluster_b": { "name": "nome cluster B", "theme": "tema", "note_ids": [] }
}

Considera la divisione se:
- Il pianeta ha due sotto-temi chiaramente distinti
- Le note si dividono naturalmente in due gruppi coerenti
- Ogni gruppo avrebbe almeno 5 note`;

interface NoteForClustering {
  id: string;
  text: string;
}

export async function clusterNotes(
  notes: NoteForClustering[],
): Promise<ClusterResult[]> {
  if (notes.length < 3) return [];

  const corpus = notes
    .slice(0, 200)
    .map((n) => `[${n.id}] ${n.text.slice(0, 200)}`)
    .join("\n");

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: "system", content: CLUSTER_PROMPT },
      { role: "user", content: `Note da analizzare:\n${corpus}` },
    ],
    temperature: 0.3,
    max_tokens: 2000,
  });

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content ?? "{}");
    return (parsed.clusters ?? []).filter(
      (c: ClusterResult) => c.coherence_score > 0.5,
    );
  } catch {
    return [];
  }
}

export async function detectMergeCandidate(
  planetA: { id: string; name: string; notes: string[] },
  planetB: { id: string; name: string; notes: string[] },
): Promise<{ should_merge: boolean; reason: string; similarity: number }> {
  const sampleA = planetA.notes.slice(0, 10).join("\n");
  const sampleB = planetB.notes.slice(0, 10).join("\n");

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: "system", content: MERGE_PROMPT },
      {
        role: "user",
        content: `Pianeta A: "${planetA.name}"\nNote campione:\n${sampleA}\n\nPianeta B: "${planetB.name}"\nNote campione:\n${sampleB}`,
      },
    ],
    temperature: 0.2,
    max_tokens: 300,
  });

  try {
    return JSON.parse(response.choices[0]?.message?.content ?? "{}");
  } catch {
    return { should_merge: false, reason: "Errore analisi", similarity: 0 };
  }
}

export async function detectSplitCandidate(planet: {
  id: string;
  name: string;
  notes: Array<{ id: string; text: string }>;
}): Promise<{
  should_split: boolean;
  reason: string;
  cluster_a?: { name: string; theme: string; note_ids: string[] };
  cluster_b?: { name: string; theme: string; note_ids: string[] };
}> {
  if (planet.notes.length < 10)
    return { should_split: false, reason: "Troppe poche note" };

  const corpus = planet.notes
    .map((n) => `[${n.id}] ${n.text.slice(0, 150)}`)
    .join("\n");

  const response = await client.chat.completions.create({
    model: config.opencode.model,
    messages: [
      { role: "system", content: SPLIT_PROMPT },
      {
        role: "user",
        content: `Pianeta: "${planet.name}"\nNote:\n${corpus}`,
      },
    ],
    temperature: 0.3,
    max_tokens: 800,
  });

  try {
    return JSON.parse(response.choices[0]?.message?.content ?? "{}");
  } catch {
    return { should_split: false, reason: "Errore analisi" };
  }
}
