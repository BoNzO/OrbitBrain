"use client";
import { useRouter } from "next/navigation";
import { useDailySurface } from "@/hooks/useDailySurface";
import { DailySurface } from "@/components/surface/DailySurface";
import { NavBar } from "@/components/ui/NavBar";
import { api } from "@/lib/api";

export default function SurfacePage() {
  const { surface, isLoading, mutate } = useDailySurface();
  const router = useRouter();

  async function handleRegenerate() {
    await api.surface.generate();
    mutate();
  }

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-blue-300/30 text-xs tracking-[0.4em] uppercase">
            oggi
          </h1>
          <p className="font-body text-blue-700/40 text-xs mt-1">
            {new Date().toLocaleDateString("it-IT", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
        </div>
        <button
          onClick={handleRegenerate}
          className="font-body text-blue-800/50 text-xs hover:text-blue-600"
        >
          rigenera
        </button>
      </div>

      <div className="px-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="text-blue-800 animate-breathe text-2xl">◇</div>
          </div>
        ) : surface && surface.slots.length > 0 ? (
          <DailySurface slots={surface.slots} onMutate={mutate} />
        ) : (
          <div className="text-center py-16">
            <p className="font-body text-blue-800/50 text-sm">
              Nessun intento oggi.
            </p>
            <button
              onClick={() => router.push("/capture")}
              className="mt-4 font-display text-blue-600/50 text-xs hover:text-blue-400 tracking-widest"
            >
              cattura un pensiero →
            </button>
          </div>
        )}
      </div>

      <NavBar />
    </main>
  );
}
