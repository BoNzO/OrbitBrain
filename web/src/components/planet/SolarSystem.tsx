"use client";
import { PlanetCanvas } from "./PlanetCanvas";
import type { Planet } from "@/lib/types";

interface Props {
  planets: Planet[];
  onPlanetClick: (planet: Planet) => void;
  onPlanetLongPress: (planet: Planet) => void;
}

function getOrbitalPosition(
  index: number,
  total: number,
  orbitalDistance: number,
) {
  const orbitRadius = 80 + orbitalDistance * 120;
  const angle = (index / Math.max(total, 1)) * 2 * Math.PI - Math.PI / 2;
  return {
    x: Math.cos(angle) * orbitRadius,
    y: Math.sin(angle) * orbitRadius,
  };
}

export function SolarSystem({
  planets,
  onPlanetClick,
  onPlanetLongPress,
}: Props) {
  const viewSize = Math.min(
    typeof window !== "undefined" ? window.innerWidth : 380,
    500,
  );
  const center = viewSize / 2;

  return (
    <div className="relative" style={{ width: viewSize, height: viewSize }}>
      <div
        className="absolute z-10 flex items-center justify-center"
        style={{
          left: center - 12,
          top: center - 12,
          width: 24,
          height: 24,
        }}
      >
        <div className="w-3 h-3 rounded-full bg-blue-200 shadow-[0_0_20px_#a0c0ff]" />
      </div>

      {[100, 160, 220].map((r) => (
        <div
          key={r}
          className="absolute rounded-full border border-void-700/15"
          style={{
            left: center - r,
            top: center - r,
            width: r * 2,
            height: r * 2,
          }}
        />
      ))}

      {planets.map((planet, i) => {
        const pos = getOrbitalPosition(
          i,
          planets.length,
          planet.orbital_distance,
        );
        const size =
          planet.stage === "GALASSIA"
            ? 80
            : planet.stage === "SISTEMA"
              ? 64
              : planet.stage === "PIANETA"
                ? 52
                : 40;
        const longPressTimer = {
          current: undefined as NodeJS.Timeout | undefined,
        };

        return (
          <div
            key={planet.id}
            className="absolute flex flex-col items-center gap-1 cursor-pointer"
            style={{
              left: center + pos.x - size / 2,
              top: center + pos.y - size / 2,
            }}
            onPointerDown={() => {
              longPressTimer.current = setTimeout(
                () => onPlanetLongPress(planet),
                700,
              );
            }}
            onPointerUp={() => clearTimeout(longPressTimer.current)}
            onPointerLeave={() => clearTimeout(longPressTimer.current)}
            onClick={() => onPlanetClick(planet)}
          >
            <PlanetCanvas planet={planet} size={size} scale={1.5} />
            <span
              className="font-display text-brand-400/70 text-xs tracking-wide whitespace-nowrap"
              style={{ fontSize: Math.max(8, size * 0.14) }}
            >
              {planet.name}
            </span>
          </div>
        );
      })}
    </div>
  );
}
