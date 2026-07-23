"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { usePlanetDetail } from "@/hooks/usePlanetDetail";
import { usePlanets } from "@/hooks/usePlanets";
import { PlanetCanvas } from "@/components/planet/PlanetCanvas";
import { PlanetPinchSplit } from "@/components/planet/PlanetPinchSplit";
import { PlanetIntentsList } from "@/components/planet/PlanetIntentsList";
import { PlanetNotesList } from "@/components/planet/PlanetNotesList";
import { NavBar } from "@/components/ui/NavBar";
import { STAGE_LABELS } from "@/lib/types";
import { api } from "@/lib/api";

type Tab = "intents" | "note" | "separa";

export default function PlanetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const {
    planet,
    intents,
    notes,
    isLoading,
    completeIntent,
    snoozeIntent,
    mutateNotes,
  } = usePlanetDetail(id);
  const { planets } = usePlanets();
  const [activeTab, setActiveTab] = useState<Tab>("intents");
  const [wantDelete, setWantDelete] = useState(false);

  const glowColor = planet?.genome?.visual_dna.palette.glow ?? "#5a8aff";
  const planetType = planet?.genome?.visual_dna.planet_type ?? "";

  async function handleMoveIntent(intentId: string, targetPlanetId: string) {
    if (!planet) return;
    await api.planets.moveIntent(planet.id, intentId, targetPlanetId);
  }

  if (isLoading || !planet) {
    return (
      <main className="min-h-dvh bg-void-950 flex items-center justify-center">
        <div className="text-gray-600 animate-breathe text-4xl">◎</div>
      </main>
    );
  }

  const tabs: Array<{ key: Tab; label: string; count?: number }> = [
    {
      key: "intents",
      label: "intents",
      count: intents.filter((i) => i.status === "open").length,
    },
    { key: "note", label: "note", count: notes.length },
    { key: "separa", label: "separa" },
  ];

  const daysSinceLastNote = planet.last_note_at
    ? Math.floor(
        (Date.now() - new Date(planet.last_note_at).getTime()) /
          (1000 * 60 * 60 * 24),
      )
    : null;

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div
        className="px-6 pt-12 pb-8 flex flex-col items-center gap-4"
        style={{ "--planet-glow": glowColor } as React.CSSProperties}
      >
        <button
          onClick={() => router.back()}
          className="self-start text-gray-500 text-sm font-body hover:text-brand-500 transition-colors"
        >
          ← sistema solare
        </button>

        <button
          onClick={async () => {
            if (!wantDelete) {
              setWantDelete(true);
              return;
            }
            await api.planets.delete(id);
            router.push("/solar-system");
          }}
          className="self-end text-gray-600 text-xs font-body hover:text-red-500 transition-colors -mt-8"
        >
          {wantDelete ? "conferma eliminazione" : "elimina"}
        </button>

        <PlanetCanvas planet={planet} size={160} scale={2.5} />

        <div className="text-center">
          <h1 className="font-display text-2xl text-blue-100">{planet.name}</h1>
          <p className="font-body text-brand-400 text-sm mt-1">
            {STAGE_LABELS[planet.stage]} · {notes.length} note
          </p>

          {planet.orbital_distance > 0.5 && (
            <p className="font-body text-gray-500/60 text-xs mt-1">
              {planet.orbital_distance > 0.85
                ? "❄️ pianeta ghiacciato"
                : "🌑 in deriva orbitale"}
              {daysSinceLastNote !== null &&
                ` — ${daysSinceLastNote} giorni senza note`}
            </p>
          )}

          {planetType && (
            <p className="font-display text-gray-600/50 text-xs tracking-widest uppercase mt-1">
              {planetType.replace("_", " ")}
            </p>
          )}
        </div>

        {planet.theme_summary && (
          <p className="font-body text-brand-500/60 text-xs text-center max-w-xs leading-relaxed italic">
            &ldquo;{planet.theme_summary}&rdquo;
          </p>
        )}
      </div>

      <div className="flex border-b border-void-700/20 px-4 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-3 font-display text-xs tracking-widest uppercase
              transition-all duration-300 border-b-2 -mb-px
              ${
                activeTab === tab.key
                  ? "text-brand-300 border-blue-500"
                  : "text-gray-500 border-transparent hover:text-brand-500"
              }`}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className="ml-1.5 text-brand-400">({tab.count})</span>
            )}
          </button>
        ))}
      </div>

      <div className="px-4">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === "intents" && (
            <PlanetIntentsList
              intents={intents}
              planet={planet}
              allPlanets={planets.filter((p) => p.id !== planet.id)}
              onComplete={completeIntent}
              onSnooze={snoozeIntent}
              onMove={handleMoveIntent}
            />
          )}

          {activeTab === "note" && (
            <PlanetNotesList
              notes={notes}
              currentPlanetId={planet.id}
              allPlanets={planets}
              onMutate={mutateNotes}
              planetGlow={glowColor}
            />
          )}

          {activeTab === "separa" && (
            <div className="flex flex-col items-center gap-6 py-8">
              <p className="font-body text-gray-500/70 text-sm text-center max-w-xs leading-relaxed">
                Tira il pianeta per separarlo in due nebulose. Devi tenere per 3
                secondi continui.
              </p>
              <PlanetPinchSplit
                planet={planet}
                onSplit={() => router.push("/solar-system")}
              />
            </div>
          )}
        </motion.div>
      </div>

      <NavBar />
    </main>
  );
}
