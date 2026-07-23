"use client";
import { useRouter } from "next/navigation";
import { useImport } from "@/hooks/useImport";
import { ImportUploader } from "@/components/import/ImportUploader";
import { ImportProgress } from "@/components/import/ImportProgress";
import { ProposedPlanetsReview } from "@/components/import/ProposedPlanetsReview";
import { NavBar } from "@/components/ui/NavBar";

export default function ImportPage() {
  const { session, isProcessing, error, startImport, confirmPlanets } =
    useImport();
  const router = useRouter();

  async function handleConfirm(confirmed: string[], rejected: string[]) {
    await confirmPlanets(confirmed, rejected);
    router.push("/solar-system");
  }

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-brand-300/30 text-xs tracking-[0.4em] uppercase">
          import
        </h1>
        <p className="font-body text-gray-500/40 text-xs mt-1">
          Porta qui la tua storia cognitiva da Apple Notes
        </p>
      </div>

      <div className="px-4">
        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl border border-red-900/30 bg-red-900/10">
            <p className="font-body text-red-400 text-sm">{error}</p>
          </div>
        )}

        {!session && !isProcessing && (
          <>
            <ImportUploader
              onContent={startImport}
              isProcessing={isProcessing}
            />
            <div className="mt-8 px-4 py-4 rounded-xl border border-void-700/10 bg-void-800/20">
              <p className="font-display text-gray-500/50 text-xs tracking-widest uppercase mb-2">
                Come esportare da Apple Notes
              </p>
              <ol className="font-body text-gray-600/50 text-xs space-y-1">
                <li>1. Apri Apple Notes su Mac</li>
                <li>2. Seleziona le note da esportare (⌘A per tutte)</li>
                <li>3. File → Esporta come PDF... oppure copia il testo</li>
                <li>4. Oppure: File → Esporta → seleziona formato .enex</li>
              </ol>
            </div>
          </>
        )}

        {(isProcessing || session) &&
          session?.status !== "review" &&
          session?.status !== "done" && <ImportProgress session={session!} />}

        {session?.status === "review" &&
          session.proposed_planets.length > 0 && (
            <ProposedPlanetsReview
              planets={session.proposed_planets}
              onConfirm={handleConfirm}
            />
          )}

        {session?.status === "done" && (
          <div className="text-center py-8">
            <p className="font-display text-brand-300 text-sm">
              Il tuo universo è stato aggiornato.
            </p>
            <button
              onClick={() => router.push("/solar-system")}
              className="mt-4 font-body text-brand-400 text-xs hover:text-brand-400 transition-colors"
            >
              vai al sistema solare →
            </button>
          </div>
        )}
      </div>

      <NavBar />
    </main>
  );
}
