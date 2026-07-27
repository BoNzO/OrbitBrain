export type PlanetStage =
  "NEBULOSA" | "PROTO_PIANETA" | "PIANETA" | "SISTEMA" | "GALASSIA";
export type OrbitalState =
  "ATTIVO" | "IN_CROCIERA" | "IN_DERIVA" | "GHIACCIATO" | "RIAVVICINAMENTO";

export const STAGE_LABELS: Record<PlanetStage, string> = {
  NEBULOSA: "Nebulosa",
  PROTO_PIANETA: "Proto-Pianeta",
  PIANETA: "Pianeta",
  SISTEMA: "Sistema",
  GALASSIA: "Galassia",
};

export interface PlanetPalette {
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
}

export interface Planet {
  id: string;
  name: string;
  theme_summary: string | null;
  stage: PlanetStage;
  orbital_distance: number;
  mass: number;
  semantic_health: number;
  color_palette: PlanetPalette | null;
  genome: {
    visual_dna: {
      palette: PlanetPalette;
      planet_type: string;
      ring_system: boolean;
      moon_count: number;
    };
  } | null;
  stage_sprites: Record<string, StageSprite>;
  last_note_at: string | null;
  confirmed: boolean;
  created_at: string;
}

export interface StageSprite {
  spritesheet_url: string;
  anchor_url: string;
  frame_count: number;
  frame_width: number;
  frame_height: number;
  animation_fps: number;
}

export interface Note {
  id: string;
  planet_id: string;
  text: string;
  title: string | null;
  source: string;
  original_date: string | null;
  image_url: string | null;
  ocr_text: string | null;
  created_at: string;
}

export interface Intent {
  id: string;
  planet_id: string;
  text: string;
  status: "open" | "done" | "archived";
  urgency: "oggi" | "settimana" | "indefinito";
  snooze_until: string | null;
  event_date: string | null;
  event_summary: string | null;
  created_at: string;
}

export interface SurfaceSlot {
  layer: "oggi" | "settimana" | "mente";
  planet_id: string;
  type: "intent" | "note" | "insight";
  content: string;
  intent_id?: string;
  reasoning: string;
  manual_override?: boolean;
}

export interface DailySurface {
  id: string;
  date: string;
  slots: SurfaceSlot[];
  feedback: string | null;
  generated_at: string;
  _protectedCount?: number;
}

export interface ProposedPlanet {
  temp_id: string;
  suggested_name: string;
  theme_summary: string;
  note_count: number;
  sample_notes: string[];
}

export interface ImportSession {
  id: string;
  source: string;
  status: string;
  total_notes: number;
  processed_notes: number;
  planets_created: number;
  duplicates_detected: number;
  proposed_planets: ProposedPlanet[];
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface EtereSearchResult {
  capture_id: string;
  planet_id: string;
  planet_name: string;
  content: string;
  source: string;
  similarity: number;
  created_at: string;
}

export interface EtereStats {
  total_captures: number;
  indexed_captures: number;
  pending_captures: number;
  coverage_percentage: number;
}

export interface PlanetMergeProposal {
  id: string;
  planet_a_id: string;
  planet_b_id: string;
  similarity_score: number;
  status: "pending" | "accepted" | "rejected";
  proposed_at: string;
}

export interface PlanetSplitProposal {
  id: string;
  planet_id: string;
  cluster_a: { name: string; note_ids: string[]; theme: string };
  cluster_b: { name: string; note_ids: string[]; theme: string };
  status: "pending" | "accepted" | "rejected";
  proposed_at: string;
}

export interface Insight {
  id: string;
  type: "connection" | "pattern" | "contradiction" | "abandoned" | "emerging";
  title: string;
  body: string;
  planet_ids: string[];
  seen: boolean;
  surface_layer: string | null;
  created_at: string;
}

export interface MemoriaSnapshot {
  period: "week" | "month" | "3months" | "year";
  label: string;
  date: string;
  planets: Array<{
    id: string;
    name: string;
    stage: PlanetStage;
    mass: number;
    orbital_distance: number;
  }>;
}
