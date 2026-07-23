"use client";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Note, Planet } from "@/lib/types";
import { api } from "@/lib/api";
import { NoteDetailModal } from "./NoteDetailModal";

interface Props {
  notes: Note[];
  currentPlanetId?: string;
  allPlanets?: Planet[];
  onMutate?: () => void;
  planetGlow?: string;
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
  onMutate,
  planetGlow = "#1a3a8e",
}: Props) {
  const [movingNote, setMovingNote] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const [deletingNote, setDeletingNote] = useState<string | null>(null);
  const [detailNote, setDetailNote] = useState<Note | null>(null);
  const lastClickRef = useRef<number>(0);

  if (notes.length === 0) {
    return (
      <p className="font-body text-gray-600 text-sm text-center py-8">
        nessuna nota accumulata
      </p>
    );
  }

  async function handleMove(noteId: string, targetPlanetId: string) {
    if (!currentPlanetId) return;
    await api.planets.moveNote(currentPlanetId, noteId, targetPlanetId);
    setMovingNote(null);
    onMutate?.();
  }

  async function handleSaveEdit(noteId: string, newText: string) {
    if (!currentPlanetId) return;
    await api.planets.updateNote(currentPlanetId, noteId, newText);
    setEditingNote(null);
    onMutate?.();
  }

  async function handleConfirmDelete(noteId: string) {
    if (!currentPlanetId) return;
    await api.planets.deleteNote(currentPlanetId, noteId);
    setDeletingNote(null);
    onMutate?.();
  }

  return (
    <div className="flex flex-col gap-2">
      {notes.map((note) => (
        <div key={note.id} className="relative group">
          {editingNote?.id === note.id ? (
            <div className="px-4 py-3 rounded-xl border border-blue-600/40 bg-void-800/40">
              <textarea
                value={editingNote.text}
                onChange={(e) =>
                  setEditingNote({ ...editingNote, text: e.target.value })
                }
                rows={3}
                className="w-full bg-transparent text-blue-200/80 text-sm leading-relaxed focus:outline-none resize-none"
                autoFocus
              />
              <div className="flex gap-2 mt-2 justify-end">
                <button
                  onClick={() => setEditingNote(null)}
                  className="font-body text-gray-600 text-xs hover:text-brand-400 px-2"
                >
                  annulla
                </button>
                <button
                  onClick={() => handleSaveEdit(note.id, editingNote.text)}
                  className="font-body text-brand-400 text-xs hover:text-blue-200 px-2"
                >
                  salva
                </button>
              </div>
            </div>
          ) : (
            <div
              className="px-4 py-3 rounded-xl border-l-2 border-void-700/10 bg-void-800/20"
              style={{
                borderLeftColor: planetGlow,
                boxShadow: `0 0 6px ${planetGlow}22`,
              }}
              onClick={() => {
                const now = Date.now();
                if (now - lastClickRef.current < 350) {
                  setDetailNote(note);
                }
                lastClickRef.current = now;
              }}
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
              <p className="font-body text-blue-200/80 text-sm leading-relaxed">
                {note.text}
              </p>
              <div className="flex items-center justify-between mt-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-body text-gray-600 text-xs">
                    {note.original_date
                      ? new Date(note.original_date).toLocaleDateString(
                          "it-IT",
                          {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          },
                        )
                      : new Date(note.created_at).toLocaleDateString("it-IT", {
                          day: "numeric",
                          month: "long",
                        })}
                  </span>
                  <span className="text-gray-700 text-xs">·</span>
                  <span className="font-body text-gray-700 text-xs">
                    {SOURCE_LABELS[note.source] ?? note.source}
                  </span>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() =>
                      setEditingNote({ id: note.id, text: note.text })
                    }
                    className="font-body text-gray-500 text-[10px] hover:text-brand-400"
                  >
                    ✎ modifica
                  </button>
                  <button
                    onClick={() => setDeletingNote(note.id)}
                    className="font-body text-gray-500 text-[10px] hover:text-red-400"
                  >
                    ✕ elimina
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Delete confirmation overlay */}
          <AnimatePresence>
            {deletingNote === note.id && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 rounded-xl bg-red-900/20 backdrop-blur-sm flex items-center justify-center gap-3 z-10"
              >
                <button
                  onClick={() => setDeletingNote(null)}
                  className="font-body text-brand-400 text-xs px-3 py-1.5 border border-brand-800/30 rounded-lg hover:border-blue-600"
                >
                  annulla
                </button>
                <button
                  onClick={() => handleConfirmDelete(note.id)}
                  className="font-body text-red-300 text-xs px-3 py-1.5 border border-red-800/50 rounded-lg hover:border-red-600"
                >
                  elimina
                </button>
              </motion.div>
            )}
          </AnimatePresence>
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
              className="w-full bg-void-800 rounded-2xl p-5 border border-void-700/30"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="font-display text-brand-400/70 text-xs tracking-widest mb-4">
                sposta nota in
              </p>
              <div className="flex flex-col gap-2">
                {allPlanets
                  .filter((p) => p.id !== currentPlanetId)
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleMove(movingNote, p.id)}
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

      {detailNote && (
        <NoteDetailModal
          note={detailNote}
          planets={allPlanets}
          currentPlanetId={currentPlanetId}
          onClose={() => setDetailNote(null)}
          onEdit={async (noteId, text) => {
            if (!currentPlanetId) return;
            await api.planets.updateNote(currentPlanetId, noteId, text);
            setDetailNote(null);
            onMutate?.();
          }}
          onDelete={async (noteId) => {
            if (!currentPlanetId) return;
            await api.planets.deleteNote(currentPlanetId, noteId);
            setDetailNote(null);
            onMutate?.();
          }}
          onMove={async (noteId, targetPlanetId) => {
            if (!currentPlanetId) return;
            await api.planets.moveNote(currentPlanetId, noteId, targetPlanetId);
            setDetailNote(null);
            onMutate?.();
          }}
        />
      )}
    </div>
  );
}
