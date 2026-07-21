import { runAggregation } from "./aggregator.service.js";
import { runReasoning } from "./reasoning.service.js";
import { indexPendingNotes } from "./etere.service.js";
import { getDb } from "../db/client.js";
import type { SemanticEngineStatus } from "../types.js";

let isRunning = false;

export function getEngineStatus(): SemanticEngineStatus {
  const state = getDb()
    .prepare("SELECT * FROM semantic_engine_state WHERE id = 1")
    .get() as Record<string, unknown>;
  return {
    last_aggregation_at: (state?.last_aggregation_at as string) ?? null,
    pending_note_count: (state?.pending_note_count as number) ?? 0,
    last_insight_at: (state?.last_insight_at as string) ?? null,
    is_running: isRunning,
  };
}

export async function runFullCycle(): Promise<void> {
  if (isRunning) {
    console.log("[Engine] Already running, skipping.");
    return;
  }
  isRunning = true;
  console.log("[Engine] Starting full cycle...");
  try {
    await indexPendingNotes(100);
    await runAggregation();
    await runReasoning();
    console.log("[Engine] Full cycle complete.");
  } catch (err) {
    console.error("[Engine] Cycle failed:", err);
  } finally {
    isRunning = false;
  }
}

export async function triggerIfNeeded(): Promise<void> {
  const db = getDb();
  const pending = (
    db
      .prepare("SELECT COUNT(*) as n FROM notes WHERE etere_indexed = 0")
      .get() as { n: number }
  ).n;
  if (pending >= 10) {
    console.log(`[Engine] ${pending} pending notes — triggering cycle.`);
    runFullCycle().catch(console.error);
  }
}
