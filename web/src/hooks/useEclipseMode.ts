"use client";
import { useState, useCallback } from "react";

interface EclipseModeState {
  isActive: boolean;
  eclipsedPlanetId: string | null;
  activate: (planetId: string) => void;
  exit: () => void;
}

export function useEclipseMode(): EclipseModeState {
  const [eclipsedPlanetId, setEclipsedPlanetId] = useState<string | null>(null);

  const activate = useCallback((planetId: string) => {
    setEclipsedPlanetId((prev) => (prev === planetId ? null : planetId));
  }, []);

  const exit = useCallback(() => {
    setEclipsedPlanetId(null);
  }, []);

  return {
    isActive: eclipsedPlanetId !== null,
    eclipsedPlanetId,
    activate,
    exit,
  };
}
