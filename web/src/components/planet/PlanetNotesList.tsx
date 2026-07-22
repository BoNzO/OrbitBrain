"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Note, Planet } from "@/lib/types";
import { api } from "@/lib/api";

interface Props {
  notes: Note[];
  currentPlanetId?: string;
  allPlanets?: Planet[];
  onMove?: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  capture: "cattura",
  apple_notes: "Apple Notes",
  manual: "manuale",
  paste: "incollata",
};

export function PlanetNotesList({
  notes,
  currentPlanetId,
  allPlanets,
  onMove,
}: Props) {
  const [movingNote, setMovingNote] = useState<string | null>(null);

  if (notes.length === 0) {
    return (
      <p className="font-body text-blue-800 text-sm text-center py-8">
        nessuna nota accumulata
      </p>
    );
  }

  async function handleMove(noteId: string, targetPlanetId: string) {
    if (!currentPlanetId) return;
    await api.planets.moveNote(currentPlanetId, noteId, targetPlanetId);
    setMovingNote(null);
    onMove?.();
  }

  return (
    <div className="flex flex-col gap-2">
      {notes.map((note) => (
        <div
          key={note.id}
          className="px-4 py-3 rounded-xl border border-blue-900/10 bg-void-800/20"
          onPointerDown={() => {
            if (!allPlanets) return;
            const t = setTimeout(() => setMovingNote(note.id), 600);
            document.addEventListener("pointerup", () => clearTimeout(t), {
              once: true,
            });
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            if (allPlanets) setMovingNote(note.id);
          }}
        >
          {note.title && (
            <p className="font-display text-blue-400/70 text-xs tracking-wide mb-1">
              {note.title}
            </p>
          )}
          <p className="font-body text-blue-200/80 text-sm leading-relaxed">
            {note.text}
          </p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="font-body text-blue-800 text-xs">
              {note.original_date
                ? new Date(note.original_date).toLocaleDateString("it-IT", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : new Date(note.created_at).toLocaleDateString("it-IT", {
                    day: "numeric",
                    month: "long",
                  })}
            </span>
            <span className="text-blue-900 text-xs">·</span>
            <span className="font-body text-blue-900 text-xs">
              {SOURCE_LABELS[note.source] ?? note.source}
            </span>
          </div>
        </div>
      ))}

      <AnimatePresence>
        {movingNote && allPlanets && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-void-950/80 backdrop-blur-sm z-50 flex items-end pb-8 px-4"
            onClick={() => setMovingNote(null)}
          >
            <motion.div
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              className="w-full bg-void-800 rounded-2xl p-5 border border-blue-900/30"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="font-display text-blue-400/70 text-xs tracking-widest mb-4">
                sposta nota in
              </p>
              <div className="flex flex-col gap-2">
                {allPlanets
                  .filter((p) => p.id !== currentPlanetId)
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleMove(movingNote, p.id)}
                      className="text-left px-4 py-3 rounded-xl border border-blue-900/20 hover:border-blue-700/40 transition-colors"
                    >
                      <span className="font-body text-blue-200 text-sm">
                        {p.name}
                      </span>
                      <span className="font-body text-blue-700 text-xs ml-2">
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
