"use client";
import { motion, AnimatePresence } from "framer-motion";
import { PlanetCanvas } from "@/components/planet/PlanetCanvas";
import { SurfaceSlot } from "./SurfaceSlot";
import type { Planet, SurfaceSlot as SurfaceSlotType } from "@/lib/types";
import { STAGE_LABELS } from "@/lib/types";

interface Props {
  planet: Planet;
  slots: SurfaceSlotType[];
  isActive: boolean;
  onExit: () => void;
  onComplete: (intentId: string) => void;
  onSnooze: (intentId: string) => void;
}

export function EclipseOverlay({
  planet,
  slots,
  isActive,
  onExit,
  onComplete,
  onSnooze,
}: Props) {
  const glowColor = planet.genome?.visual_dna.palette.glow ?? "#5a8aff";

  return (
    <AnimatePresence>
      {isActive && (
        <>
          <motion.div
            key="eclipse-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-void-950/85 backdrop-blur-sm z-40"
            onClick={onExit}
          />

          <motion.div
            key="eclipse-panel"
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ type: "spring", stiffness: 400, damping: 35 }}
            className="fixed inset-x-4 top-[15vh] z-50 rounded-2xl overflow-hidden
              border border-void-700/30"
            style={
              {
                background: `linear-gradient(to bottom, ${glowColor}08, #0a0515)`,
                "--planet-glow": glowColor,
              } as React.CSSProperties
            }
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-4 px-5 pt-5 pb-4">
              <PlanetCanvas planet={planet} size={56} scale={1.5} />
              <div>
                <p className="font-display text-blue-200 text-base">
                  {planet.name}
                </p>
                <p className="font-body text-brand-400 text-xs">
                  {STAGE_LABELS[planet.stage]} · modalità eclisse
                </p>
              </div>
              <button
                onClick={onExit}
                className="ml-auto text-gray-500 hover:text-brand-500
                  transition-colors font-body text-xl leading-none"
              >
                ×
              </button>
            </div>

            <div
              className="h-px opacity-20 mx-5"
              style={{
                background: `linear-gradient(to right, transparent, ${glowColor}, transparent)`,
              }}
            />

            <div className="px-4 py-4 flex flex-col gap-2 max-h-[50vh] overflow-y-auto">
              {slots.length === 0 ? (
                <p className="font-body text-gray-500 text-sm text-center py-6">
                  nessun intent aperto
                </p>
              ) : (
                slots.map((slot, i) => (
                  <SurfaceSlot
                    key={i}
                    slot={slot}
                    planetGlow={glowColor}
                    onComplete={() =>
                      slot.intent_id && onComplete(slot.intent_id)
                    }
                    onSnooze={() => slot.intent_id && onSnooze(slot.intent_id)}
                  />
                ))
              )}
            </div>

            <div className="px-5 py-3 border-t border-void-700/10">
              <p className="font-body text-gray-600/50 text-xs text-center">
                le altre pianete non ti disturbano
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
