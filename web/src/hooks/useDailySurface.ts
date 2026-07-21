import useSWR from "swr";
import { useCallback } from "react";
import { api } from "@/lib/api";
import type { DailySurface, SurfaceSlot } from "@/lib/types";

export function useDailySurface() {
  const { data, isLoading, error, mutate } = useSWR<DailySurface>(
    "/surface/today",
    () => api.surface.today(),
    { refreshInterval: 60_000 },
  );

  const surface = data ?? null;

  const slotsOggi = (surface?.slots ?? []).filter((s) => s.layer === "oggi");
  const slotsSettimana = (surface?.slots ?? []).filter(
    (s) => s.layer === "settimana",
  );
  const slotsMente = (surface?.slots ?? []).filter((s) => s.layer === "mente");

  const snooze = useCallback(
    async (intentId: string) => {
      await api.surface.snooze(intentId);
      mutate();
    },
    [mutate],
  );

  const complete = useCallback(
    async (intentId: string) => {
      await api.surface.complete(intentId);
      mutate();
    },
    [mutate],
  );

  const sendFeedback = useCallback(
    async (feedback: string) => {
      if (!surface) return;
      await api.surface.feedback(surface.id, feedback);
      mutate();
    },
    [surface, mutate],
  );

  const portaOggiAction = useCallback(
    async (planetId: string) => {
      await api.planets.portaOggi(planetId);
      mutate();
    },
    [mutate],
  );

  return {
    surface,
    isLoading,
    error,
    slotsOggi,
    slotsSettimana,
    slotsMente,
    snooze,
    complete,
    sendFeedback,
    portaOggi: portaOggiAction,
    mutate,
  };
}
