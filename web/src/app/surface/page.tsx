"use client";
import { useState, useCallback } from "react";
import { useDailySurface } from "@/hooks/useDailySurface";
import { usePlanets } from "@/hooks/usePlanets";
import { useEclipseMode } from "@/hooks/useEclipseMode";
import { SurfaceSlot } from "@/components/surface/SurfaceSlot";
import { PeriscopeView } from "@/components/surface/PeriscopeView";
import { PeriscopeBack } from "@/components/surface/PeriscopeBack";
import { EclipseOverlay } from "@/components/surface/EclipseOverlay";
import { NavBar } from "@/components/ui/NavBar";
import { useHaptic } from "@/hooks/useHaptic";
import type { SurfaceSlot as SurfaceSlotType } from "@/lib/types";

export default function SurfacePage() {
  const {
    surface,
    isLoading,
    slotsOggi,
    slotsSettimana,
    slotsMente,
    snooze,
    complete: completeIntent,
  } = useDailySurface();
  const { planets } = usePlanets();
  const eclipse = useEclipseMode();
  const haptic = useHaptic();

  function getPlanetGlow(planetId: string): string {
    return (
      planets.find((c) => c.id === planetId)?.genome?.visual_dna.palette.glow ??
      "#5a8aff"
    );
  }

  const handleSlotLongPress = useCallback(
    (slot: SurfaceSlotType) => {
      haptic.medium();
      eclipse.activate(slot.planet_id);
    },
    [eclipse, haptic],
  );

  const eclipsedPlanet = eclipse.eclipsedPlanetId
    ? (planets.find((c) => c.id === eclipse.eclipsedPlanetId) ?? null)
    : null;

  const eclipsedSlots = eclipse.eclipsedPlanetId
    ? [...slotsOggi, ...slotsSettimana, ...slotsMente].filter(
        (s) => s.planet_id === eclipse.eclipsedPlanetId,
      )
    : [];

  const periscopeItems: Array<{
    text: string;
    urgency: string;
    planet_id: string;
  }> = [];

  const LAYER_LABELS: Record<string, string> = {
    oggi: "oggi",
    settimana: "questa settimana",
    mente: "tieni a mente",
  };

  const layers = [
    { key: "oggi" as const, slots: slotsOggi },
    { key: "settimana" as const, slots: slotsSettimana },
    { key: "mente" as const, slots: slotsMente },
  ];

  if (isLoading) {
    return (
      <main className="min-h-dvh bg-void-950 flex items-center justify-center">
        <div className="text-gray-600 animate-breathe text-4xl">◈</div>
      </main>
    );
  }

  const frontContent = (
    <div className="flex flex-col gap-8 px-4 mt-4">
      {layers.map(
        ({ key, slots }) =>
          slots.length > 0 && (
            <section key={key}>
              <h2 className="font-display text-brand-500/60 text-xs tracking-widest uppercase mb-3 px-1">
                {LAYER_LABELS[key]}
              </h2>
              <div className="flex flex-col gap-2">
                {slots.map((slot, i) => (
                  <div
                    key={i}
                    onPointerDown={() => {
                      const t = setTimeout(
                        () => handleSlotLongPress(slot),
                        700,
                      );
                      document.addEventListener(
                        "pointerup",
                        () => clearTimeout(t),
                        { once: true },
                      );
                    }}
                  >
                    <SurfaceSlot
                      slot={slot}
                      planetGlow={getPlanetGlow(slot.planet_id)}
                      onComplete={() =>
                        slot.intent_id && completeIntent(slot.intent_id)
                      }
                      onSnooze={() => slot.intent_id && snooze(slot.intent_id)}
                    />
                  </div>
                ))}
              </div>
            </section>
          ),
      )}
    </div>
  );

  const backContent = (
    <PeriscopeBack
      items={periscopeItems}
      planets={planets}
      protectedCount={surface?._protectedCount ?? 0}
    />
  );

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-2">
        <h1 className="font-display text-brand-300/30 text-xs tracking-[0.4em] uppercase">
          {new Date().toLocaleDateString("it-IT", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </h1>
        <p className="font-body text-gray-600/40 text-xs mt-0.5">
          ruota con due dita per vedere cosa c&apos;è dietro
        </p>
      </div>

      <PeriscopeView
        frontContent={frontContent}
        backContent={backContent}
        className="mx-0"
      />

      {eclipsedPlanet && (
        <EclipseOverlay
          planet={eclipsedPlanet}
          slots={eclipsedSlots}
          isActive={eclipse.isActive}
          onExit={eclipse.exit}
          onComplete={completeIntent}
          onSnooze={snooze}
        />
      )}

      <NavBar />
    </main>
  );
}
