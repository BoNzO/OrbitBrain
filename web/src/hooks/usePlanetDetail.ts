import useSWR from "swr";
import { api } from "@/lib/api";
import type { Planet, Intent, Note } from "@/lib/types";

export function usePlanetDetail(id: string) {
  const {
    data: planet,
    isLoading: loadingPlanet,
    mutate: mutatePlanet,
  } = useSWR<Planet>(id ? `/planets/${id}` : null, () => api.planets.get(id), {
    refreshInterval: 15_000,
  });

  const {
    data: intents,
    isLoading: loadingIntents,
    mutate: mutateIntents,
  } = useSWR<Intent[]>(id ? `/planets/${id}/intents` : null, () =>
    api.planets.intents(id),
  );

  const {
    data: notes,
    isLoading: loadingNotes,
    mutate: mutateNotes,
  } = useSWR<Note[]>(id ? `/planets/${id}/notes` : null, () =>
    api.planets.notes(id),
  );

  const completeIntent = async (intentId: string) => {
    await api.surface.complete(intentId);
    mutateIntents();
  };

  const snoozeIntent = async (intentId: string) => {
    await api.surface.snooze(intentId);
    mutateIntents();
  };

  return {
    planet,
    intents: intents ?? [],
    notes: notes ?? [],
    isLoading: loadingPlanet || loadingIntents || loadingNotes,
    completeIntent,
    snoozeIntent,
    mutate: mutatePlanet,
    mutateNotes,
    mutateIntents,
  };
}
