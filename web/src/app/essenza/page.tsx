"use client";
import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useEtereSearch } from "@/hooks/useEtereSearch";
import { EtereResult } from "@/components/essenza/EtereResult";
import { NavBar } from "@/components/ui/NavBar";

export default function EssenzaPage() {
  const { query, results, isSearching, searched, error, search, reset } =
    useEtereSearch();
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const v = inputRef.current?.value.trim();
    if (v) search(v);
  }

  return (
    <main className="min-h-dvh bg-void-950 flex flex-col pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-brand-300/25 text-xs tracking-[0.4em] uppercase">
          l&apos;etere
        </h1>
        <p className="font-body text-gray-500/50 text-xs mt-1">
          tutto ciò che hai mai catturato
        </p>
      </div>

      <div className="px-4">
        <form onSubmit={handleSubmit} className="relative">
          <input
            ref={inputRef}
            type="text"
            defaultValue={query}
            placeholder="Cerca qualcosa che hai scritto..."
            className="w-full bg-void-800/40 border border-void-700/20 rounded-2xl
              px-5 py-4 text-blue-100 placeholder-gray-600 font-body text-base
              focus:outline-none focus:border-brand-800/20 pr-14 transition-colors"
            autoFocus
          />
          <button
            type="submit"
            disabled={isSearching}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-400
              hover:text-brand-400 transition-colors disabled:opacity-40 font-display text-lg"
          >
            {isSearching ? "◌" : "◈"}
          </button>
        </form>
        {query && (
          <button
            onClick={reset}
            className="mt-2 text-gray-600 text-xs hover:text-brand-400 transition-colors px-1"
          >
            × cancella
          </button>
        )}
      </div>

      <div className="flex-1 px-4 mt-6">
        <AnimatePresence mode="wait">
          {isSearching && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex justify-center pt-12"
            >
              <div className="text-gray-600 animate-breathe text-3xl">◎</div>
            </motion.div>
          )}
          {error && (
            <motion.p
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-body text-gray-500 text-sm text-center pt-8"
            >
              {error}
            </motion.p>
          )}
          {searched && !isSearching && results.length === 0 && (
            <motion.p
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-body text-gray-600 text-sm text-center pt-8"
            >
              nessun ricordo trovato
            </motion.p>
          )}
          {results.length > 0 && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col gap-2"
            >
              <p className="font-display text-gray-500/50 text-xs tracking-widest mb-2 px-1">
                {results.length} ricordi trovati
              </p>
              {results.map((r, i) => (
                <EtereResult key={r.capture_id} result={r} index={i} />
              ))}
            </motion.div>
          )}
          {!searched && !isSearching && (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center pt-16 gap-3"
            >
              <div className="text-5xl animate-float text-gray-700/50">◎</div>
              <p className="font-body text-gray-600/50 text-xs text-center max-w-[200px]">
                scrivi in linguaggio naturale — ogni nota importata e catturata
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <NavBar />
    </main>
  );
}
