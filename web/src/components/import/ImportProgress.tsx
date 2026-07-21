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
    <div className="flex flex-col gap-4">
      <p className="font-body text-blue-400/70 text-sm">
        {STATUS_LABELS[session.status] ?? session.status}
      </p>
      {session.total_notes > 0 && (
        <div>
          <div className="flex justify-between text-xs text-blue-800/50 mb-1">
            <span>
              {session.processed_notes} / {session.total_notes} note
            </span>
            <span>{pct}%</span>
          </div>
          <div className="h-0.5 bg-void-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-blue-500/60 rounded-full"
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
