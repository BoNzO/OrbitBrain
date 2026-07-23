"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SurfaceSlot } from "@/components/surface/SurfaceSlot";
import type { Intent, Planet } from "@/lib/types";

interface Props {
  intents: Intent[];
  planet: Planet;
  allPlanets: Planet[];
  onComplete: (id: string) => void;
  onSnooze: (id: string) => void;
  onMove: (intentId: string, targetPlanetId: string) => void;
}

const URGENCY_LABELS: Record<string, string> = {
  oggi: "oggi",
  settimana: "questa settimana",
  indefinito: "",
};

export function PlanetIntentsList({
  intents,
  planet,
  allPlanets,
  onComplete,
  onSnooze,
  onMove,
}: Props) {
  const [movingIntent, setMovingIntent] = useState<string | null>(null);
  const glowColor = planet.genome?.visual_dna.palette.glow ?? "#5a8aff";
  const open = intents.filter((i) => i.status === "open");

  const byUrgency = {
    oggi: open.filter((i) => i.urgency === "oggi"),
    settimana: open.filter((i) => i.urgency === "settimana"),
    indefinito: open.filter((i) => i.urgency === "indefinito"),
  };

  if (open.length === 0) {
    return (
      <p className="font-body text-gray-600 text-sm text-center py-8">
        nessun intent aperto
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {(Object.entries(byUrgency) as [string, Intent[]][])
        .filter(([, items]) => items.length > 0)
        .map(([urgency, items]) => (
          <section key={urgency}>
            {URGENCY_LABELS[urgency] && (
              <h3 className="font-display text-gray-500/60 text-xs tracking-widest uppercase mb-2 px-1">
                {URGENCY_LABELS[urgency]}
              </h3>
            )}
            <div className="flex flex-col gap-2">
              {items.map((intent) => (
                <div
                  key={intent.id}
                  onPointerDown={() => {
                    const t = setTimeout(() => setMovingIntent(intent.id), 600);
                    document.addEventListener(
                      "pointerup",
                      () => clearTimeout(t),
                      { once: true },
                    );
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setMovingIntent(intent.id);
                  }}
                >
                  <SurfaceSlot
                    slot={{
                      layer: urgency as any,
                      planet_id: planet.id,
                      type: "intent",
                      content: intent.text,
                      intent_id: intent.id,
                      reasoning: `Creato il ${new Date(intent.created_at).toLocaleDateString("it-IT")}`,
                    }}
                    planetGlow={glowColor}
                    onComplete={() => onComplete(intent.id)}
                    onSnooze={() => onSnooze(intent.id)}
                  />
                </div>
              ))}
            </div>
          </section>
        ))}

      <AnimatePresence>
        {movingIntent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-void-950/80 backdrop-blur-sm z-50 flex items-end pb-8 px-4"
            onClick={() => setMovingIntent(null)}
          >
            <motion.div
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              className="w-full bg-void-800 rounded-2xl p-5 border border-void-700/30"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="font-display text-brand-400/70 text-xs tracking-widest mb-4">
                sposta in
              </p>
              <div className="flex flex-col gap-2">
                {allPlanets
                  .filter((p) => p.id !== planet.id)
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        onMove(movingIntent, p.id);
                        setMovingIntent(null);
                      }}
                      className="text-left px-4 py-3 rounded-xl border border-void-700/20 hover:border-brand-700/40 transition-colors"
                    >
                      <span className="font-body text-gray-300 text-sm">
                        {p.name}
                      </span>
                      <span className="font-body text-gray-500 text-xs ml-2">
                        {p.stage}
                      </span>
                    </button>
                  ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
