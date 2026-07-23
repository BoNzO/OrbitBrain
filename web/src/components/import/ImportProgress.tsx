"use client";
import { motion } from "framer-motion";
import type { ImportSession } from "@/lib/types";

const STATUS_LABELS: Record<string, string> = {
  pending: "In attesa...",
  parsing: "Leggendo le note...",
  clustering: "Il motore semantico sta analizzando il corpus...",
  review: "Pianeti proposti — conferma la tua mappa cognitiva",
  done: "Import completato.",
  error: "Errore durante l'import.",
};

export function ImportProgress({ session }: { session: ImportSession }) {
  const pct =
    session.total_notes > 0
      ? Math.round((session.processed_notes / session.total_notes) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-4 items-center text-center">
      <p className="font-body text-gray-400 text-sm">
        {STATUS_LABELS[session.status] ?? session.status}
      </p>
      {session.total_notes > 0 && (
        <div className="w-full max-w-xs">
          <div className="flex justify-between text-xs text-gray-600 mb-2">
            <span className="font-body">
              {session.processed_notes} / {session.total_notes} note
            </span>
            <span className="font-display text-brand-400">{pct}%</span>
          </div>
          <div className="h-1 bg-void-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400"
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
