"use client";
import type { Note } from "@/lib/types";

interface Props {
  notes: Note[];
}

const SOURCE_LABELS: Record<string, string> = {
  capture: "cattura",
  apple_notes: "Apple Notes",
  manual: "manuale",
  paste: "incollata",
};

export function PlanetNotesList({ notes }: Props) {
  if (notes.length === 0) {
    return (
      <p className="font-body text-blue-800 text-sm text-center py-8">
        nessuna nota accumulata
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {notes.map((note) => (
        <div
          key={note.id}
          className="px-4 py-3 rounded-xl border border-blue-900/10 bg-void-800/20"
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
    </div>
  );
}
