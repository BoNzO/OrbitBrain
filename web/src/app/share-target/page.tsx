"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useHaptic } from "@/hooks/useHaptic";

type ShareState = "processing" | "done" | "error" | "skipped";

export default function ShareTargetPage() {
  const [state, setState] = useState<ShareState>("processing");
  const [message, setMessage] = useState("");
  const router = useRouter();
  const haptic = useHaptic();

  useEffect(() => {
    async function handleShare() {
      const searchParams = new URLSearchParams(window.location.search);
      const title = searchParams.get("title") ?? "";
      const text = searchParams.get("text") ?? "";
      const url = searchParams.get("url") ?? "";

      try {
        if (url && url.startsWith("http")) {
          await api.captures.createFromUrl(url, title || undefined);
          haptic.medium();
          setMessage("Link catturato");
          setState("done");
        } else if (text) {
          const combined = [title, text].filter(Boolean).join(" — ");
          await api.captures.create({
            rawText: combined,
            source: "share",
          });
          haptic.medium();
          setMessage("Pensiero catturato");
          setState("done");
        } else {
          setState("skipped");
          setMessage("Niente da catturare");
        }
      } catch {
        setState("error");
        setMessage("Errore nella cattura");
      }

      setTimeout(() => router.replace("/solar-system"), 1500);
    }

    handleShare();
  }, [router, haptic]);

  const icons: Record<ShareState, string> = {
    processing: "◌",
    done: "◈",
    error: "○",
    skipped: "◇",
  };

  return (
    <main className="min-h-dvh bg-void-950 flex flex-col items-center justify-center gap-4">
      <div
        className={`text-5xl ${state === "processing" ? "animate-breathe text-gray-600" : "text-brand-400"}`}
      >
        {icons[state]}
      </div>
      {message && (
        <p className="font-display text-brand-400/70 text-sm tracking-widest">
          {message}
        </p>
      )}
    </main>
  );
}
