"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { NebulaWaiting } from "@/components/coldstart/NebulaWaiting";
import { RotatingPhrase } from "@/components/coldstart/RotatingPhrase";
import { api } from "@/lib/api";

export default function ColdStartPage() {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [firstDone, setFirstDone] = useState(false);
  const router = useRouter();

  async function handleSubmit() {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await api.captures.create({ rawText: text, source: "text" });
      setFirstDone(true);
      setTimeout(() => router.push("/solar-system"), 2500);
    } catch {
      setSending(false);
    }
  }

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center gap-12 px-8 bg-void-950">
      <NebulaWaiting />
      <div className="text-center min-h-[2rem]">
        {firstDone ? (
          <p className="font-display text-brand-300 text-lg animate-[fadeIn_0.8s_ease]">
            Il sistema ha trovato un centro. Cominciamo.
          </p>
        ) : (
          <RotatingPhrase />
        )}
      </div>
      {!firstDone && (
        <div className="w-full max-w-sm">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" &&
              !e.shiftKey &&
              (e.preventDefault(), handleSubmit())
            }
            rows={3}
            autoFocus
            className="w-full bg-void-800/50 border border-void-700/30 rounded-lg
              px-4 py-3 text-blue-100 font-body focus:outline-none focus:border-brand-600/50 resize-none"
          />
          {text.trim() && (
            <button
              onClick={handleSubmit}
              disabled={sending}
              className="mt-3 w-full py-3 font-display text-sm tracking-widest text-brand-300
                border border-brand-800/30 rounded-lg hover:border-brand-600/70 transition-all disabled:opacity-50"
            >
              {sending ? "..." : "inizia"}
            </button>
          )}
        </div>
      )}
    </main>
  );
}
