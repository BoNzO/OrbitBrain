"use client";
import type { SurfaceSlot as SurfaceSlotType } from "@/lib/types";
import { SurfaceSlot } from "./SurfaceSlot";
import { api } from "@/lib/api";

interface Props {
  slots: SurfaceSlotType[];
  onMutate: () => void;
}

const LAYER_LABELS: Record<string, string> = {
  oggi: "Oggi",
  settimana: "Questa settimana",
  mente: "Tieni a mente",
};

export function DailySurface({ slots, onMutate }: Props) {
  const layers = ["oggi", "settimana", "mente"];

  async function handleComplete(intentId: string) {
    await api.surface.complete(intentId);
    onMutate();
  }

  async function handleSnooze(intentId: string) {
    await api.surface.snooze(intentId);
    onMutate();
  }

  return (
    <div className="flex flex-col gap-6">
      {layers.map((layer) => {
        const layerSlots = slots.filter((s) => s.layer === layer);
        if (layerSlots.length === 0) return null;
        return (
          <div key={layer}>
            <h3 className="font-display text-gray-600/50 text-[10px] tracking-[0.3em] uppercase mb-3">
              {LAYER_LABELS[layer]}
            </h3>
            <div className="flex flex-col gap-2">
              {layerSlots.map((slot, i) => (
                <SurfaceSlot
                  key={slot.intent_id ?? i}
                  slot={slot}
                  onComplete={handleComplete}
                  onSnooze={handleSnooze}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
