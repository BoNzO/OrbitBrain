"use client";
import type { SurfaceSlot as SurfaceSlotType } from "@/lib/types";

interface Props {
  slot: SurfaceSlotType;
  planetGlow?: string;
  onComplete?: (intentId: string) => void;
  onSnooze?: (intentId: string) => void;
}

export function SurfaceSlot({ slot, planetGlow, onComplete, onSnooze }: Props) {
  const layerColors: Record<string, string> = {
    oggi: "border-blue-600/30 bg-brand-950/30",
    settimana: "border-blue-800/20 bg-void-800/30",
    mente: "border-void-700/15 bg-void-900/30",
  };

  return (
    <div
      className={`rounded-xl border px-4 py-3 ${layerColors[slot.layer] ?? layerColors.mente}`}
    >
      <p className="font-body text-gray-300 text-sm leading-relaxed">
        {slot.content}
      </p>
      <div className="flex items-center justify-between mt-2">
        <span className="font-body text-gray-600/40 text-[10px]">
          {slot.reasoning}
        </span>
        <div className="flex gap-2">
          {onComplete && slot.intent_id && (
            <button
              onClick={() => onComplete(slot.intent_id!)}
              className="font-body text-gray-500/60 text-[10px] hover:text-brand-500"
            >
              ✔ fatto
            </button>
          )}
          {onSnooze && slot.intent_id && (
            <button
              onClick={() => onSnooze(slot.intent_id!)}
              className="font-body text-gray-600/40 text-[10px] hover:text-brand-400"
            >
              ⊘ rimanda
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
