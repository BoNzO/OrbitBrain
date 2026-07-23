"use client";
import { useRouter } from "next/navigation";
import { usePlanets } from "@/hooks/usePlanets";
import { SolarSystem } from "@/components/planet/SolarSystem";
import { NavBar } from "@/components/ui/NavBar";
import { api } from "@/lib/api";
import { useHaptic } from "@/hooks/useHaptic";
import type { Planet } from "@/lib/types";

export default function SolarSystemPage() {
  const { planets, isLoading, isEmpty } = usePlanets();
  const router = useRouter();
  const haptic = useHaptic();

  if (isEmpty && !isLoading) {
    router.replace("/coldstart");
    return null;
  }

  async function handleLongPress(planet: Planet) {
    haptic.medium();
    await api.planets.portaOggi(planet.id);
    router.push("/surface");
  }

  return (
    <main className="min-h-dvh bg-void-950 flex flex-col pb-20">
      <div className="px-6 pt-12 pb-2">
        <h1 className="font-display text-brand-300/25 text-xs tracking-[0.4em] uppercase">
          il tuo universo
        </h1>
        <p className="font-body text-gray-600/40 text-xs mt-0.5">
          tieni premuto su un pianeta per portarlo in superficie
        </p>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-gray-600 animate-breathe text-4xl">◎</div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <SolarSystem
            planets={planets}
            onPlanetClick={(p) => router.push(`/planet/${p.id}`)}
            onPlanetLongPress={handleLongPress}
          />
        </div>
      )}

      {!isLoading && planets.length < 3 && (
        <div className="px-6 pb-4 text-center">
          <button
            onClick={() => router.push("/import")}
            className="font-body text-gray-600/50 text-xs hover:text-brand-400 transition-colors"
          >
            Importa note da Apple Notes →
          </button>
        </div>
      )}

      <NavBar />
    </main>
  );
}
