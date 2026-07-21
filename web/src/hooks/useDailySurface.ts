import useSWR from "swr";
import { api } from "@/lib/api";
import type { DailySurface } from "@/lib/types";

export function useDailySurface() {
  const { data, isLoading, error, mutate } = useSWR<DailySurface>(
    "/surface/today",
    () => api.surface.today(),
    { refreshInterval: 60_000 },
  );

  return {
    surface: data ?? null,
    isLoading,
    error,
    mutate,
  };
}
