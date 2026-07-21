import { useMemo } from "react";
import { usePlanets } from "./usePlanets";
import type { MemoriaSnapshot, Planet, PlanetStage } from "@/lib/types";

const PERIODS = [
  { key: "week" as const, label: "una settimana fa", days: 7 },
  { key: "month" as const, label: "un mese fa", days: 30 },
  { key: "3months" as const, label: "tre mesi fa", days: 90 },
  { key: "year" as const, label: "un anno fa", days: 365 },
];

const STAGE_THRESHOLDS: [PlanetStage, number][] = [
  ["GALASSIA", 81],
  ["SISTEMA", 31],
  ["PIANETA", 11],
  ["PROTO_PIANETA", 3],
  ["NEBULOSA", 0],
];

function estimateStageAtDate(planet: Planet, targetDate: Date): PlanetStage {
  const created = new Date(planet.created_at);
  if (targetDate < created) return "NEBULOSA";
  const daysTotal = (Date.now() - created.getTime()) / (1000 * 60 * 60 * 24);
  const daysPast =
    (targetDate.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
  const estimatedMass = Math.round(
    planet.mass * (daysPast / Math.max(daysTotal, 1)),
  );
  for (const [stage, threshold] of STAGE_THRESHOLDS) {
    if (estimatedMass >= threshold) return stage;
  }
  return "NEBULOSA";
}

function estimateOrbitalDistance(planet: Planet, targetDate: Date): number {
  const created = new Date(planet.created_at);
  if (targetDate < created) return 1;
  const daysSinceThen =
    (Date.now() - targetDate.getTime()) / (1000 * 60 * 60 * 24);
  return Math.min(1, daysSinceThen / 30);
}

export function useMemoria() {
  const { planets, isLoading } = usePlanets();

  const snapshots = useMemo(
    (): MemoriaSnapshot[] =>
      PERIODS.map((period) => {
        const targetDate = new Date(
          Date.now() - period.days * 24 * 60 * 60 * 1000,
        );
        const activePlanets = planets
          .filter((p) => new Date(p.created_at) <= targetDate)
          .map((p) => ({
            id: p.id,
            name: p.name,
            stage: estimateStageAtDate(p, targetDate),
            mass: Math.round(
              p.mass *
                ((targetDate.getTime() - new Date(p.created_at).getTime()) /
                  (Date.now() - new Date(p.created_at).getTime())),
            ),
            orbital_distance: estimateOrbitalDistance(p, targetDate),
          }));
        return {
          period: period.key,
          label: period.label,
          date: targetDate.toISOString(),
          planets: activePlanets,
        };
      }),
    [planets],
  );

  const notesThisWeek = useMemo(() => {
    const current = planets.reduce((s, p) => s + p.mass, 0);
    const weekSnapshot = snapshots[0];
    const past = weekSnapshot?.planets.reduce((s, p) => s + p.mass, 0) ?? 0;
    return Math.max(0, current - past);
  }, [planets, snapshots]);

  return { snapshots, isLoading, planets, notesThisWeek };
}
