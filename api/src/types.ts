export type PlanetStage =
  "NEBULOSA" | "PROTO_PIANETA" | "PIANETA" | "SISTEMA" | "GALASSIA";

export const STAGE_THRESHOLDS: Record<PlanetStage, number> = {
  NEBULOSA: 0,
  PROTO_PIANETA: 3,
  PIANETA: 11,
  SISTEMA: 31,
  GALASSIA: 81,
};

export const STAGE_LABELS: Record<PlanetStage, string> = {
  NEBULOSA: "Nebulosa",
  PROTO_PIANETA: "Proto-Pianeta",
  PIANETA: "Pianeta",
  SISTEMA: "Sistema",
  GALASSIA: "Galassia",
};

export type OrbitalState =
  "ATTIVO" | "IN_CROCIERA" | "IN_DERIVA" | "GHIACCIATO" | "RIAVVICINAMENTO";
export type CaptureSource =
  | "text"
  | "voice"
  | "screenshot"
  | "camera"
  | "camera_roll"
  | "clipboard"
  | "link"
  | "share";
export type NoteSource = "capture" | "apple_notes" | "manual" | "paste";
export type IntentUrgency = "oggi" | "settimana" | "indefinito";
export type IntentStatus = "open" | "done" | "archived";
export type SurfaceLayer = "oggi" | "settimana" | "mente";
export type ImportSource = "apple_notes_enex" | "html" | "txt" | "paste";
export type ImportStatus =
  "pending" | "parsing" | "clustering" | "review" | "done" | "error";

export interface Planet {
  id: string;
  name: string;
  theme_summary: string | null;
  stage: PlanetStage;
  orbital_distance: number;
  mass: number;
  semantic_health: number;
  saturation_score: number;
  saturation_detected_at: string | null;
  color_palette: PlanetPalette | null;
  genome: PlanetGenome | null;
  stage_sprites: Record<string, StageSpriteData>;
  last_note_at: string | null;
  confirmed: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlanetPalette {
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
}

export interface PlanetGenome {
  planet_id: string;
  name: string;
  personality_profile: {
    dominant_themes: string[];
    energy_type: string;
    emotional_tone: string;
    corpus_entropy: number;
  };
  visual_dna: {
    palette: PlanetPalette;
    planet_type:
      "rocky" | "gaseous" | "aquatic" | "desert" | "arctic" | "volcanic";
    surface_features: string[];
    atmosphere_color: string;
    ring_system: boolean;
    moon_count: number;
    luminosity: number;
    animation_style: string;
  };
  generation_params: {
    replicate_model: string;
    base_seed: number;
    style_tokens: string[];
    negative_tokens: string[];
  };
}

export interface StageSpriteData {
  spritesheet_url: string;
  anchor_url: string;
  frame_count: number;
  frame_width: number;
  frame_height: number;
  animation_fps: number;
}

export interface Note {
  id: string;
  planet_id: string | null;
  text: string;
  title: string | null;
  embedding: number[] | null;
  etere_indexed: boolean;
  source: NoteSource;
  import_session_id: string | null;
  original_date: string | null;
  original_tags: string[];
  cluster_id: string | null;
  image_url: string | null;
  ocr_text: string | null;
  created_at: string;
}

export interface Capture {
  id: string;
  raw_text: string;
  audio_transcript: string | null;
  source: CaptureSource;
  planet_id: string | null;
  note_id: string | null;
  interpreted_type: "intent" | "context" | "ambiguous" | null;
  interpreted_content: string | null;
  clarification_asked: boolean;
  clarification_text: string | null;
  created_at: string;
}

export interface Intent {
  id: string;
  planet_id: string;
  text: string;
  status: IntentStatus;
  urgency: IntentUrgency;
  snooze_until: string | null;
  source_capture_id: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface SurfaceSlot {
  layer: SurfaceLayer;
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
  feedback: "centrata" | "alcune_mancanze" | "off_today" | null;
  generated_at: string;
  _protectedCount?: number;
}

export interface ImportSession {
  id: string;
  source: ImportSource;
  status: ImportStatus;
  total_notes: number;
  processed_notes: number;
  planets_created: number;
  planets_updated: number;
  duplicates_detected: number;
  proposed_planets: ProposedPlanet[];
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface ProposedPlanet {
  temp_id: string;
  suggested_name: string;
  theme_summary: string;
  note_count: number;
  sample_notes: string[];
}

export interface InterpretationResult {
  type: "intent" | "context" | "ambiguous";
  content: string;
  urgency?: IntentUrgency;
  planet_hint?: string;
  needs_clarification: boolean;
  clarification_question?: string;
}

export interface ParsedNote {
  text: string;
  title: string | null;
  original_date: string | null;
  original_tags: string[];
  source: NoteSource;
}

export type PlanetType =
  "rocky" | "gaseous" | "aquatic" | "desert" | "arctic" | "volcanic";

export type PlanetAnimationStyle =
  | "slow_rotation"
  | "surface_shimmer"
  | "atmospheric_pulse"
  | "volcanic_activity"
  | "arctic_aurora"
  | "desert_heatwave";

export interface PlanetEvolutionJob {
  planet_id: string;
  from_stage: PlanetStage;
  to_stage: PlanetStage;
  trigger: "note_threshold" | "import" | "manual";
}

export interface SpriteGenerationResult {
  spritesheet_url: string;
  anchor_url: string;
  frame_count: number;
  frame_width: number;
  frame_height: number;
  animation_fps: number;
}

export interface PlanetLibraryItem {
  id: string;
  planet_type: PlanetType;
  palette_primary: string;
  spritesheet_url: string;
  anchor_url: string;
  frame_count: number;
  frame_width: number;
  frame_height: number;
}

export type InsightType =
  "connection" | "pattern" | "contradiction" | "abandoned" | "emerging";

export interface Insight {
  id: string;
  type: InsightType;
  title: string;
  body: string;
  planet_ids: string[];
  seen: boolean;
  surface_layer: string | null;
  created_at: string;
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

export interface ClusterResult {
  cluster_id: string;
  theme: string;
  note_ids: string[];
  representative_notes: string[];
  coherence_score: number;
}

export interface SemanticEngineStatus {
  last_aggregation_at: string | null;
  pending_note_count: number;
  last_insight_at: string | null;
  is_running: boolean;
}
