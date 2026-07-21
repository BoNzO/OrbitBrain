"use client";
import { NavBar } from "@/components/ui/NavBar";

export default function EssenzaPage() {
  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-blue-300/30 text-xs tracking-[0.4em] uppercase">
          essenza
        </h1>
        <p className="font-body text-blue-700/40 text-xs mt-1">
          La memoria profonda del tuo sistema solare
        </p>
      </div>
      <div className="px-4 text-center py-16">
        <p className="font-body text-blue-800/50 text-sm">
          In arrivo nel prossimo aggiornamento.
        </p>
      </div>
      <NavBar />
    </main>
  );
}
