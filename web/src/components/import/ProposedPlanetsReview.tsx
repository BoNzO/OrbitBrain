"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import type { ProposedPlanet } from "@/lib/types";

interface Props {
  planets: ProposedPlanet[];
  onConfirm: (confirmed: string[], rejected: string[]) => void;
}

export function ProposedPlanetsReview({ planets, onConfirm }: Props) {
  const [selected, setSelected] = useState<Set<string>>(
    new Set(planets.map((p) => p.temp_id)),
  );

  function toggle(id: string) {
    setSelected((prev) => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="font-body text-brand-400/70 text-sm leading-relaxed">
        Il motore semantico ha identificato {planets.length} Mondi nel tuo
        corpus. Conferma quelli che vuoi aggiungere al tuo sistema solare.
      </p>

      <div className="flex flex-col gap-3">
        {planets.map((p, i) => (
          <motion.div
            key={p.temp_id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={`px-4 py-4 rounded-2xl border cursor-pointer transition-all
              ${
                selected.has(p.temp_id)
                  ? "border-blue-600/50 bg-brand-900/20"
                  : "border-void-700/20 bg-void-800/20 opacity-50"
              }`}
            onClick={() => toggle(p.temp_id)}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="font-display text-gray-300 text-sm">
                {p.suggested_name}
              </p>
              <div className="flex items-center gap-2">
                <span className="font-body text-gray-500 text-xs">
                  {p.note_count} note
                </span>
                <div
                  className={`w-4 h-4 rounded-full border transition-colors ${
                    selected.has(p.temp_id)
                      ? "bg-blue-500 border-blue-400"
                      : "border-blue-800"
                  }`}
                />
              </div>
            </div>
            <p className="font-body text-gray-500/70 text-xs leading-relaxed">
              {p.theme_summary}
            </p>
            {p.sample_notes.length > 0 && (
              <p className="font-body text-gray-600/50 text-xs mt-2 italic line-clamp-1">
                &ldquo;{p.sample_notes[0]}&rdquo;
              </p>
            )}
          </motion.div>
        ))}
      </div>

      <button
        onClick={() => {
          const confirmed = planets
            .filter((p) => selected.has(p.temp_id))
            .map((p) => p.temp_id);
          const rejected = planets
            .filter((p) => !selected.has(p.temp_id))
            .map((p) => p.temp_id);
          onConfirm(confirmed, rejected);
        }}
        className="w-full py-3 font-display text-sm tracking-widest text-brand-300
          border border-brand-800/30 rounded-2xl hover:border-brand-600/70 transition-all"
      >
        conferma {selected.size} pianeti →
      </button>
    </div>
  );
}
