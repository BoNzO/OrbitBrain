"use client";
import { useState, useCallback } from "react";
import useSWR from "swr";
import { useDailySurface } from "@/hooks/useDailySurface";
import { usePlanets } from "@/hooks/usePlanets";
import { useEclipseMode } from "@/hooks/useEclipseMode";
import { SurfaceSlot } from "@/components/surface/SurfaceSlot";
import { PeriscopeView } from "@/components/surface/PeriscopeView";
import { PeriscopeBack } from "@/components/surface/PeriscopeBack";
import { EclipseOverlay } from "@/components/surface/EclipseOverlay";

import { useHaptic } from "@/hooks/useHaptic";
import { api } from "@/lib/api";
import type { SurfaceSlot as SurfaceSlotType } from "@/lib/types";
import type { Intent } from "@/lib/types";

type IntentWithPlanet = Intent & { planet_name: string };

function formatDateLabel(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = d.getTime() - today.getTime();
  const dayMs = 86400000;

  if (diff >= 0 && diff < dayMs) return "Oggi";
  if (diff >= dayMs && diff < 2 * dayMs) return "Domani";
  return d.toLocaleDateString("it-IT", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function groupIntentsByDate(intents: IntentWithPlanet[]) {
  const grouped: Record<string, IntentWithPlanet[]> = {};
  const noDate: IntentWithPlanet[] = [];

  for (const intent of intents) {
    if (intent.event_date) {
      if (!grouped[intent.event_date]) grouped[intent.event_date] = [];
      grouped[intent.event_date].push(intent);
    } else {
      noDate.push(intent);
    }
  }

  const sortedDates = Object.keys(grouped).sort((a, b) => a.localeCompare(b));
  return { grouped, sortedDates, noDate };
}

export default function SurfacePage() {
  const {
    surface,
    isLoading,
    slotsOggi,
    slotsSettimana,
    slotsMente,
    snooze,
    complete: completeIntent,
    mutate: mutateSurface,
  } = useDailySurface();
  const { planets } = usePlanets();
  const eclipse = useEclipseMode();
  const haptic = useHaptic();

  const { data: allIntents, mutate: mutateIntents } = useSWR(
    "/intents",
    () => api.intents.listAll(),
    { refreshInterval: 30_000 },
  );

  const [editingIntentId, setEditingIntentId] = useState<string | null>(null);
  const [editingIntentText, setEditingIntentText] = useState("");

  async function handleDeleteIntent(intentId: string) {
    await api.intents.deleteIntent(intentId);
    mutateIntents();
    mutateSurface();
  }

  function handleStartEdit(intent: { id: string; text: string }) {
    setEditingIntentId(intent.id);
    setEditingIntentText(intent.text);
  }

  async function handleSaveEdit(intentId: string) {
    if (!editingIntentText.trim()) return;
    await api.intents.updateIntent(intentId, editingIntentText.trim());
    setEditingIntentId(null);
    setEditingIntentText("");
    mutateIntents();
    mutateSurface();
  }

  function handleCancelEdit() {
    setEditingIntentId(null);
    setEditingIntentText("");
  }

  function getPlanetGlow(planetId: string): string {
    return (
      planets.find((c) => c.id === planetId)?.genome?.visual_dna.palette.glow ??
      "#5a8aff"
    );
  }

  function getPlanetColor(planetId: string): string {
    return (
      planets.find((c) => c.id === planetId)?.genome?.visual_dna.palette
        .primary ?? "#6C5DE8"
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

  const resolvedIntents: IntentWithPlanet[] = allIntents ?? [];
  const { grouped, sortedDates, noDate } = groupIntentsByDate(resolvedIntents);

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

      {/* Calendar section */}
      <div className="px-4 mt-10">
        <h2 className="font-display text-brand-500/60 text-xs tracking-widest uppercase mb-5 px-1">
          Calendario intents
        </h2>

        {resolvedIntents.length === 0 && (
          <div className="text-center py-10">
            <p className="font-body text-gray-600/50 text-sm">
              Nessun intent aperto.
            </p>
            <p className="font-body text-gray-600/30 text-xs mt-1">
              Crea un intent dalla pagina di un pianeta.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-6">
          {sortedDates.map((date) => (
            <div key={date}>
              <div className="flex items-center gap-2 mb-2 px-1">
                <div className="text-[11px] font-semibold text-brand-400/80 uppercase tracking-wider">
                  {formatDateLabel(date)}
                </div>
                <div className="flex-1 h-px bg-void-700/30" />
              </div>
              <div className="flex flex-col gap-1.5">
                {grouped[date].map((intent) => {
                  const glow = getPlanetGlow(intent.planet_id);
                  return (
                    <div
                      key={intent.id}
                      className="rounded-xl border border-void-700/20 bg-void-800/30 px-4 py-3"
                      style={{
                        borderLeftColor: glow,
                        borderLeftWidth: 2,
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                          style={{ backgroundColor: glow }}
                        />
                        {editingIntentId === intent.id ? (
                          <div className="flex-1 min-w-0 flex items-center gap-2 mt-1">
                            <input
                              type="text"
                              value={editingIntentText}
                              onChange={(e) =>
                                setEditingIntentText(e.target.value)
                              }
                              className="flex-1 bg-void-900 border border-void-600/30 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-brand-500/40"
                              autoFocus
                            />
                            <button
                              onClick={() => handleSaveEdit(intent.id)}
                              className="text-xs font-semibold text-brand-400 shrink-0"
                            >
                              Salva
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="text-xs text-gray-500 shrink-0"
                            >
                              Annulla
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex-1 min-w-0">
                              <p className="font-body text-gray-300 text-sm leading-relaxed">
                                {intent.text}
                              </p>
                              <div className="flex items-center gap-2 mt-1.5">
                                <span
                                  className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                                  style={{
                                    color: glow,
                                    backgroundColor: `${glow}18`,
                                  }}
                                >
                                  {intent.planet_name}
                                </span>
                                <span className="text-gray-600/40 text-[10px]">
                                  {intent.event_summary
                                    ? intent.event_summary
                                    : formatDateLabel(date)}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleStartEdit(intent)}
                              className="shrink-0 text-gray-600/40 hover:text-brand-400 transition-colors mt-1 mr-1"
                            >
                              <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <path
                                  d="M15.232 5.232l3.536 3.536M9 11l8.5-8.5a2 2 0 112.828 2.828L11.828 14H9v-3z"
                                  stroke="currentColor"
                                  strokeWidth="1.6"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleDeleteIntent(intent.id)}
                              className="shrink-0 text-gray-600/40 hover:text-red-400 transition-colors mt-1"
                            >
                              <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <path
                                  d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"
                                  stroke="currentColor"
                                  strokeWidth="1.6"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {noDate.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-1">
                <div className="text-[11px] font-semibold text-gray-600/60 uppercase tracking-wider">
                  Senza data
                </div>
                <div className="flex-1 h-px bg-void-700/30" />
              </div>
              <div className="flex flex-col gap-1.5">
                {noDate.map((intent) => {
                  const glow = getPlanetGlow(intent.planet_id);
                  return (
                    <div
                      key={intent.id}
                      className="rounded-xl border border-void-700/20 bg-void-800/30 px-4 py-3"
                      style={{
                        borderLeftColor: glow,
                        borderLeftWidth: 2,
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                          style={{ backgroundColor: glow }}
                        />
                        {editingIntentId === intent.id ? (
                          <div className="flex-1 min-w-0 flex items-center gap-2 mt-1">
                            <input
                              type="text"
                              value={editingIntentText}
                              onChange={(e) =>
                                setEditingIntentText(e.target.value)
                              }
                              className="flex-1 bg-void-900 border border-void-600/30 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-brand-500/40"
                              autoFocus
                            />
                            <button
                              onClick={() => handleSaveEdit(intent.id)}
                              className="text-xs font-semibold text-brand-400 shrink-0"
                            >
                              Salva
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="text-xs text-gray-500 shrink-0"
                            >
                              Annulla
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex-1 min-w-0">
                              <p className="font-body text-gray-300 text-sm leading-relaxed">
                                {intent.text}
                              </p>
                              <div className="flex items-center gap-2 mt-1.5">
                                <span
                                  className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                                  style={{
                                    color: glow,
                                    backgroundColor: `${glow}18`,
                                  }}
                                >
                                  {intent.planet_name}
                                </span>
                                <span className="text-gray-600/40 text-[10px]">
                                  {intent.urgency === "oggi"
                                    ? "Oggi"
                                    : intent.urgency === "settimana"
                                      ? "Questa settimana"
                                      : "Senza scadenza"}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleStartEdit(intent)}
                              className="shrink-0 text-gray-600/40 hover:text-brand-400 transition-colors mt-1 mr-1"
                            >
                              <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <path
                                  d="M15.232 5.232l3.536 3.536M9 11l8.5-8.5a2 2 0 112.828 2.828L11.828 14H9v-3z"
                                  stroke="currentColor"
                                  strokeWidth="1.6"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleDeleteIntent(intent.id)}
                              className="shrink-0 text-gray-600/40 hover:text-red-400 transition-colors mt-1"
                            >
                              <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <path
                                  d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"
                                  stroke="currentColor"
                                  strokeWidth="1.6"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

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
    </main>
  );
}
