"use client";
import { useMemoria } from "@/hooks/useMemoria";
import { MemoriaTimeline } from "@/components/memoria/MemoriaTimeline";
import { NavBar } from "@/components/ui/NavBar";

export default function MemoriaPage() {
  const { snapshots, isLoading, planets, notesThisWeek } = useMemoria();

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-brand-300/25 text-xs tracking-[0.4em] uppercase">
          la memoria
        </h1>
        <p className="font-body text-gray-500/40 text-xs mt-1">
          come si è evoluto il tuo sistema solare
        </p>
      </div>

      {notesThisWeek > 0 && (
        <div className="mx-4 mb-8 px-5 py-4 rounded-2xl border border-void-700/20 bg-void-800/20">
          <p className="font-display text-brand-400/70 text-xs tracking-widest uppercase mb-1">
            questa settimana
          </p>
          <p className="font-body text-gray-300 text-sm">
            {notesThisWeek} note accumulate
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center pt-12">
          <div className="text-gray-600 animate-breathe text-3xl">◎</div>
        </div>
      ) : (
        <div className="px-4">
          <MemoriaTimeline
            snapshots={snapshots}
            currentPlanetCount={planets.length}
          />
        </div>
      )}

      <NavBar />
    </main>
  );
}
