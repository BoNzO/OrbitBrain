import { useState, useCallback } from "react";
import { api } from "@/lib/api";
import type { ImportSession } from "@/lib/types";

export function useImport() {
  const [session, setSession] = useState<ImportSession | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startImport = useCallback(async (content: string, source: string) => {
    setIsProcessing(true);
    setError(null);
    try {
      const res = await api.import.start(content, source);
      const poll = setInterval(async () => {
        const s = await api.import.status(res.session_id);
        setSession(s);
        if (
          s.status === "review" ||
          s.status === "done" ||
          s.status === "error"
        ) {
          clearInterval(poll);
          setIsProcessing(false);
        }
      }, 2000);
    } catch (err) {
      setError(String(err));
      setIsProcessing(false);
    }
  }, []);

  const confirmPlanets = useCallback(
    async (confirmed: string[], rejected: string[]) => {
      if (!session) return;
      await api.import.confirm(session.id, confirmed, rejected);
      setSession(null);
    },
    [session],
  );

  return { session, isProcessing, error, startImport, confirmPlanets };
}
