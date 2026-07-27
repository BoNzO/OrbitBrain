"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { usePlanets } from "@/hooks/usePlanets";
import { api } from "@/lib/api";
import type { Planet } from "@/lib/types";

const SolarSystem = dynamic(
  () => import("@/components/planet/SolarSystem").then((m) => m.SolarSystem),
  { ssr: false },
);

export default function SolarSystemPage() {
  const { planets, isLoading, isEmpty, mutate } = usePlanets();
  const router = useRouter();
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");

  if (isEmpty && !isLoading) {
    router.replace("/coldstart");
    return null;
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    const planet = await api.planets.create(newName.trim());
    setShowNew(false);
    setNewName("");
    await mutate();
    router.push(`/planet/${planet.id}`);
  }

  return (
    <main className="min-h-dvh bg-[#08080D] flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4">
        {isLoading ? (
          <div className="text-ink-mid animate-breathe text-4xl">◎</div>
        ) : (
          <SolarSystem
            planets={planets}
            onPlanetClick={(p) => router.push(`/planet/${p.id}`)}
            onPlanetLongPress={(p) => router.push(`/planet/${p.id}`)}
          />
        )}
      </div>

      {/* New planet button */}
      <div className="flex justify-center pb-6 px-4">
        {showNew ? (
          <div className="flex items-center gap-2 bg-elevated border border-line/20 rounded-14 px-4 py-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome del nuovo pianeta..."
              className="bg-transparent text-ink-hi text-sm focus:outline-none placeholder-ink-low/50 w-48"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            />
            <button
              onClick={handleCreate}
              disabled={!newName.trim()}
              className="text-sm font-semibold text-violet-mid disabled:text-ink-low/40"
            >
              Crea
            </button>
            <button
              onClick={() => {
                setShowNew(false);
                setNewName("");
              }}
              className="text-sm text-ink-low"
            >
              Annulla
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-2 text-sm text-ink-low hover:text-violet-mid transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            Nuovo pianeta
          </button>
        )}
      </div>
    </main>
  );
}
