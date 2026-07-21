import { useState, useCallback } from "react";
import { api } from "@/lib/api";
import type { EtereSearchResult } from "@/lib/types";

export function useEtereSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<EtereSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (q: string, planetId?: string) => {
    if (!q.trim()) return;
    setQuery(q);
    setIsSearching(true);
    setError(null);
    try {
      const res = await api.etere.search(q, {
        limit: 15,
        planet_id: planetId,
      });
      setResults(res.results);
      setSearched(true);
    } catch {
      setError("L'Etere non risponde. Riprova.");
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const reset = useCallback(() => {
    setQuery("");
    setResults([]);
    setSearched(false);
    setError(null);
  }, []);

  return { query, results, isSearching, searched, error, search, reset };
}
