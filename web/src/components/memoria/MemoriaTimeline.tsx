"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { STAGE_LABELS } from "@/lib/types";
import type { MemoriaSnapshot } from "@/lib/types";

interface Props {
  snapshots: MemoriaSnapshot[];
  currentPlanetCount: number;
}

export function MemoriaTimeline({ snapshots, currentPlanetCount }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="relative">
      <div className="absolute left-6 top-0 bottom-0 w-px bg-blue-900/25" />

      <div className="relative flex items-start gap-5 pb-8">
        <div
          className="relative z-10 w-3 h-3 rounded-full bg-blue-400 mt-1.5 ml-[18px]
          ring-4 ring-void-950 shadow-[0_0_12px_rgba(96,165,250,0.5)]"
        />
        <div>
          <p className="font-display text-brand-300 text-sm">adesso</p>
          <p className="font-body text-brand-400 text-xs mt-0.5">
            {currentPlanetCount}{" "}
            {currentPlanetCount === 1 ? "pianeta" : "pianeti"} in orbita
          </p>
        </div>
      </div>

      {snapshots.map((snap) => (
        <div key={snap.period} className="relative flex items-start gap-5 pb-8">
          <div className="relative z-10 w-2.5 h-2.5 rounded-full bg-blue-800 mt-1.5 ml-[19px] ring-2 ring-void-950" />
          <div className="flex-1">
            <button
              onClick={() =>
                setExpanded(expanded === snap.period ? null : snap.period)
              }
              className="text-left w-full"
            >
              <p className="font-display text-brand-500 text-sm">
                {snap.label}
              </p>
              <p className="font-body text-gray-500 text-xs mt-0.5">
                {snap.planets.length > 0
                  ? `${snap.planets.length} ${snap.planets.length === 1 ? "pianeta" : "pianeti"}`
                  : "nessun pianeta ancora"}
              </p>
            </button>

            <AnimatePresence>
              {expanded === snap.period && snap.planets.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 flex flex-col gap-2 overflow-hidden"
                >
                  {snap.planets.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between
                      px-3 py-2 rounded-lg border border-void-700/10 bg-void-800/20"
                    >
                      <span className="font-body text-brand-300/80 text-xs">
                        {p.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-gray-500 text-xs">
                          {STAGE_LABELS[p.stage]}
                        </span>
                        <span className="font-body text-gray-600 text-xs">
                          · {p.mass} note
                        </span>
                        <div className="w-12 h-0.5 bg-void-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-700/40 rounded-full"
                            style={{
                              width: `${Math.round((1 - p.orbital_distance) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ))}

      <div className="relative flex items-start gap-5">
        <div className="relative z-10 w-2 h-2 rounded-full bg-blue-900 mt-2 ml-5 ring-2 ring-void-950" />
        <p className="font-body text-gray-700 text-xs mt-1.5">
          origine del sistema
        </p>
      </div>
    </div>
  );
}
