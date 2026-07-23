"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import type { Note, Planet } from "@/lib/types";

interface Props {
  note: Note;
  planets?: Planet[];
  currentPlanetId?: string;
  onClose: () => void;
  onEdit?: (noteId: string, text: string) => void;
  onDelete?: (noteId: string) => void;
  onMove?: (noteId: string, targetPlanetId: string) => void;
}

const SOURCE_LABELS: Record<string, string> = {
  capture: "cattura",
  apple_notes: "Apple Notes",
  manual: "manuale",
  paste: "incollata",
};

export function NoteDetailModal({
  note,
  planets,
  currentPlanetId,
  onClose,
  onEdit,
  onDelete,
  onMove,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(note.text);
  const [showMove, setShowMove] = useState(false);

  const currentPlanet = planets?.find((p) => p.id === currentPlanetId);

  async function handleSave() {
    if (editText.trim() && editText !== note.text) {
      await onEdit?.(note.id, editText);
    }
    setEditing(false);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-void-950/85 backdrop-blur-sm z-50 flex items-center justify-center px-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md bg-void-800 rounded-2xl border border-void-700/30 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-void-700/15">
          <div>
            {currentPlanet && (
              <span className="font-display text-brand-500 text-xs tracking-widest">
                {currentPlanet.name}
              </span>
            )}
            <p className="font-body text-gray-600 text-[10px] mt-0.5">
              {note.original_date
                ? new Date(note.original_date).toLocaleDateString("it-IT", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : new Date(note.created_at).toLocaleDateString("it-IT", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
              {" · "}
              {SOURCE_LABELS[note.source] ?? note.source}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-brand-400 text-lg leading-none"
          >
            ×
          </button>
        </div>

        <div className="px-5 py-4">
          {editing ? (
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={6}
              className="w-full bg-void-900/50 border border-void-700/30 rounded-xl px-3 py-2 text-blue-100 text-sm focus:outline-none resize-none"
              autoFocus
            />
          ) : (
            <p className="font-body text-blue-200/90 text-sm leading-relaxed whitespace-pre-wrap">
              {note.text}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between px-5 pb-5 pt-2">
          <div className="flex gap-2">
            {!showMove && !editing && (
              <>
                <button
                  onClick={() => {
                    setEditing(true);
                    setEditText(note.text);
                  }}
                  className="font-body text-brand-400 text-xs hover:text-brand-400 px-2 py-1 border border-brand-800/20 rounded-lg"
                >
                  ✎ modifica
                </button>
                <button
                  onClick={() => onDelete?.(note.id)}
                  className="font-body text-red-600/70 text-xs hover:text-red-400 px-2 py-1 border border-red-900/30 rounded-lg"
                >
                  ✕ elimina
                </button>
                {planets && planets.length > 1 && (
                  <button
                    onClick={() => setShowMove(true)}
                    className="font-body text-brand-400 text-xs hover:text-brand-400 px-2 py-1 border border-brand-800/20 rounded-lg"
                  >
                    ⇄ sposta
                  </button>
                )}
              </>
            )}
            {editing && (
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(false)}
                  className="font-body text-gray-600 text-xs hover:text-brand-400 px-2 py-1"
                >
                  annulla
                </button>
                <button
                  onClick={handleSave}
                  className="font-body text-brand-400 text-xs hover:text-blue-200 px-2 py-1 border border-brand-800/20 rounded-lg"
                >
                  salva
                </button>
              </div>
            )}
            {showMove && planets && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setShowMove(false)}
                  className="font-body text-gray-600 text-xs px-2 py-1"
                >
                  annulla
                </button>
                {planets
                  .filter((p) => p.id !== currentPlanetId)
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        onMove?.(note.id, p.id);
                        setShowMove(false);
                        onClose();
                      }}
                      className="font-body text-brand-500 text-xs px-2 py-1 border border-brand-800/20 rounded-lg hover:border-blue-600"
                    >
                      {p.name}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
