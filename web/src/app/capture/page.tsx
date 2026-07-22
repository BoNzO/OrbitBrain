"use client";
import { useRef, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useCapture } from "@/hooks/useCapture";
import { useHaptic } from "@/hooks/useHaptic";
import { CaptureField } from "@/components/capture/CaptureField";
import { NavBar } from "@/components/ui/NavBar";
import { api } from "@/lib/api";

const LOADING_MESSAGES = [
  "◌ Navigo nella pagina...",
  "◈ Leggo il contenuto...",
  "◎ Analizzo il tema...",
  "◇ Estraggo i concetti chiave...",
  "☆ Creo la nota arricchita...",
  "✦ Quasi fatto...",
];

export default function CapturePage() {
  const { submit, sending, captureState } = useCapture();
  const router = useRouter();
  const haptic = useHaptic();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    if (captureState !== "analyzing_link" && captureState !== "done") {
      setMsgIdx(0);
      return;
    }
    if (captureState === "done") {
      const t = setTimeout(() => router.push("/solar-system"), 800);
      return () => clearTimeout(t);
    }
    const interval = setInterval(() => {
      setMsgIdx((i) => Math.min(i + 1, LOADING_MESSAGES.length - 1));
    }, 2500);
    return () => clearInterval(interval);
  }, [captureState, router]);

  async function handleSubmit(rawText: string) {
    await submit(rawText);
    if (captureState !== "analyzing_link") {
      router.push("/solar-system");
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = (reader.result as string).split(",")[1];
      haptic.medium();
      const result = (await api.captures.createFromImage({
        imageBase64: base64,
        mimeType: file.type,
        source: "share",
      })) as { skipped?: boolean };
      if (!result.skipped) {
        setTimeout(() => router.push("/solar-system"), 800);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-blue-300/30 text-xs tracking-[0.4em] uppercase">
          cattura
        </h1>
        <p className="font-body text-blue-700/40 text-xs mt-1">
          Un pensiero, un&apos;idea, un link, una foto
        </p>
      </div>

      <div className="px-4">
        <CaptureField
          onSubmit={handleSubmit}
          sending={sending}
          placeholder="Cosa hai in mente? Puoi anche incollare un link..."
        />
      </div>

      <div className="px-4 mt-4 flex justify-center">
        <label
          className="w-14 h-14 rounded-full border border-blue-900/30
            bg-void-800/30 text-blue-600 hover:text-blue-400 transition-colors
            flex items-center justify-center cursor-pointer text-xl"
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
          ◫
        </label>
      </div>

      <AnimatePresence>
        {captureState === "analyzing_link" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-void-950/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center gap-6"
          >
            <motion.div
              key={msgIdx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-display text-blue-300 text-lg tracking-widest flex items-center gap-3"
            >
              <span className="animate-pulse text-blue-400">
                {LOADING_MESSAGES[msgIdx].split(" ")[0]}
              </span>
              <span>{LOADING_MESSAGES[msgIdx].slice(2)}</span>
            </motion.div>

            <div className="w-48 h-0.5 bg-void-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-blue-500/60 rounded-full"
                animate={{
                  width: ["0%", "30%", "60%", "85%", "95%"],
                }}
                transition={{
                  duration: 10,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            </div>
          </motion.div>
        )}
        {captureState === "done" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-void-950/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center gap-4"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300 }}
              className="text-5xl text-blue-400"
            >
              ◈
            </motion.div>
            <p className="font-display text-blue-400/70 text-sm tracking-widest">
              Nota arricchita
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <NavBar />
    </main>
  );
}
