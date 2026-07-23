"use client";
import { motion } from "framer-motion";
import type { Planet } from "@/lib/types";

interface ProtectedItem {
  text: string;
  urgency: string;
  planet_id: string;
}

interface Props {
  items: ProtectedItem[];
  planets: Planet[];
  protectedCount: number;
}

export function PeriscopeBack({ items, planets, protectedCount }: Props) {
  function getPlanetName(id: string): string {
    return planets.find((c) => c.id === id)?.name ?? "?";
  }

  function getPlanetGlow(id: string): string {
    return (
      planets.find((c) => c.id === id)?.genome?.visual_dna.palette.glow ??
      "#5a8aff"
    );
  }

  return (
    <div className="h-full flex flex-col gap-3 px-1 py-2">
      <div className="flex items-center gap-2 mb-1">
        <div className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
        <p className="font-display text-brand-500/70 text-xs tracking-widest uppercase">
          {protectedCount} intent protetti
        </p>
      </div>

      <div className="flex flex-col gap-2 overflow-hidden">
        {items.slice(0, 6).map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1 - i * 0.12, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className="flex items-center gap-3 px-3 py-2 rounded-lg
              border border-void-700/10 bg-void-800/15"
          >
            <div
              className="w-1 h-full absolute left-0 top-0 bottom-0 rounded-l-lg opacity-40"
              style={{ backgroundColor: getPlanetGlow(item.planet_id) }}
            />
            <div className="pl-2 flex-1 min-w-0">
              <p className="font-body text-brand-400/70 text-xs leading-relaxed truncate">
                {item.text}
              </p>
              <p className="font-body text-gray-500 text-xs mt-0.5">
                {getPlanetName(item.planet_id)}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {protectedCount > 6 && (
        <p className="font-body text-gray-600 text-xs text-center mt-1">
          e altri {protectedCount - 6}...
        </p>
      )}

      <p className="font-body text-gray-500/40 text-xs text-center mt-auto">
        rilascia per tornare
      </p>
    </div>
  );
}
