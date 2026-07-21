import useSWR from "swr";
import { api } from "@/lib/api";
import type { Planet } from "@/lib/types";

export function usePlanets() {
  const { data, isLoading, mutate } = useSWR<Planet[]>(
    "/planets",
    () => api.planets.list(),
    { refreshInterval: 30_000 },
  );
  return {
    planets: data ?? [],
    isLoading,
    isEmpty: !isLoading && (data?.length ?? 0) === 0,
    mutate,
  };
}
