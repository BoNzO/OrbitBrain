"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useCapture } from "@/hooks/useCapture";
import { useHaptic } from "@/hooks/useHaptic";
import { CaptureField } from "@/components/capture/CaptureField";
import { NavBar } from "@/components/ui/NavBar";
import { api } from "@/lib/api";

const URL_LOADING_MSGS = [
  "◌ Navigo nella pagina...",
  "◈ Leggo il contenuto...",
  "◎ Analizzo il tema...",
  "◇ Estraggo i concetti chiave...",
  "☆ Creo la nota arricchita...",
  "✦ Quasi fatto...",
];

const IMAGE_LOADING_MSGS = [
  "◌ Analizzo l'immagine...",
  "◎ Identifico il contenuto...",
  "◇ Estraggo il testo...",
  "☆ Comprendo il contesto...",
  "✦ Creo la nota...",
];

type ProcessingState = "idle" | "uploading_image" | "analyzing_link" | "done";

export default function CapturePage() {
  const { submit, sending, captureState } = useCapture();
  const router = useRouter();
  const haptic = useHaptic();
  const fileRef = useRef<HTMLInputElement>(null);
  const [processingState, setProcessingState] =
    useState<ProcessingState>("idle");
  const [msgIdx, setMsgIdx] = useState(0);
  const [lastSkipped, setLastSkipped] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const messages =
    processingState === "analyzing_link"
      ? URL_LOADING_MSGS
      : IMAGE_LOADING_MSGS;

  useEffect(() => {
    if (processingState === "idle") {
      setMsgIdx(0);
      return;
    }
    if (processingState === "done") {
      const t = setTimeout(() => {
        setProcessingState("idle");
        router.push("/solar-system");
      }, 1200);
      return () => clearTimeout(t);
    }
    const interval = setInterval(() => {
      setMsgIdx((i) => Math.min(i + 1, messages.length - 1));
    }, 2500);
    return () => clearInterval(interval);
  }, [processingState, router, messages.length]);

  async function handleSubmit(rawText: string) {
    await submit(rawText);
    // L'overlay URL è gestito da captureState in useCapture
    if (captureState !== "analyzing_link") {
      router.push("/solar-system");
    }
  }

  // Overlay per URL (gestito da useCapture)
  useEffect(() => {
    if (captureState === "analyzing_link") setProcessingState("analyzing_link");
    else if (captureState === "done") setProcessingState("done");
    else if (captureState === "idle" && processingState === "analyzing_link")
      setProcessingState("idle");
  }, [captureState]);

  const processImage = useCallback(
    async (base64: string, mimeType: string) => {
      setProcessingState("uploading_image");
      haptic.medium();
      try {
        const result = (await api.captures.createFromImage({
          imageBase64: base64,
          mimeType,
          source: "screenshot",
        })) as { skipped?: boolean };
        setLastSkipped(!!result.skipped);
        if (!result.skipped) {
          setProcessingState("done");
        } else {
          haptic.light();
          setProcessingState("idle");
        }
      } catch {
        setProcessingState("idle");
      }
    },
    [haptic],
  );

  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(",")[1];
        processImage(base64, file.type);
      };
      reader.readAsDataURL(file);
    },
    [processImage],
  );

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          const file = item.getAsFile();
          if (!file) continue;
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64 = (reader.result as string).split(",")[1];
            processImage(base64, file.type);
          };
          reader.readAsDataURL(file);
          return;
        }
      }
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [processImage]);

  return (
    <main className="min-h-dvh bg-void-950 pb-24 flex flex-col">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-blue-300/30 text-xs tracking-[0.4em] uppercase">
          cattura
        </h1>
        <p className="font-body text-blue-700/40 text-xs mt-1">
          Testo, link, screenshot — anche incolla direttamente
        </p>
      </div>

      <div className="px-4">
        <CaptureField
          onSubmit={handleSubmit}
          sending={sending}
          placeholder="Cosa hai in mente? Puoi anche incollare un link o uno screenshot..."
        />
      </div>

      <div className="px-4 mt-5 flex justify-center gap-4">
        <label
          className="w-14 h-14 rounded-full border border-blue-900/30 bg-void-800/30
          text-blue-600 hover:text-blue-400 transition-colors flex items-center justify-center cursor-pointer text-xl"
          title="Carica screenshot o foto"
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
        <div className="flex items-center text-blue-800 text-xs font-body">
          oppure incolla (⌘V)
        </div>
      </div>

      {/* Drop zone per immagini */}
      <div
        className={`flex-1 px-4 ${isDragging ? "opacity-50" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files[0];
          if (file && file.type.startsWith("image/")) {
            const reader = new FileReader();
            reader.onloadend = () => {
              const base64 = (reader.result as string).split(",")[1];
              processImage(base64, file.type);
            };
            reader.readAsDataURL(file);
          }
        }}
      >
        {/* Overlay trascinamento */}
        {isDragging && (
          <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
            <div className="rounded-3xl border-2 border-dashed border-blue-500/60 bg-blue-900/10 px-12 py-16 backdrop-blur-sm">
              <p className="font-display text-blue-300 text-lg tracking-widest">◫</p>
              <p className="font-body text-blue-400/70 text-sm mt-2">Rilascia l'immagine qui</p>
            </div>
          </div>
        )}

      {/* Overlay processing */}
      <AnimatePresence>
        {processingState !== "idle" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-void-950/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center gap-6"
          >
            {processingState === "done" ? (
              <>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className="text-5xl text-blue-400"
                >
                  ◈
                </motion.div>
                <p className="font-display text-blue-400/70 text-sm tracking-widest">
                  {lastSkipped ? "Nessun contenuto rilevato" : "Nota creata"}
                </p>
              </>
            ) : (
              <>
                <motion.div
                  key={msgIdx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-display text-blue-300 text-lg tracking-widest flex items-center gap-3"
                >
                  <span className="animate-pulse text-blue-400">
                    {messages[msgIdx].split(" ")[0]}
                  </span>
                  <span>{messages[msgIdx].slice(2)}</span>
                </motion.div>
                <div className="w-48 h-0.5 bg-void-700 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-blue-500/60 rounded-full"
                    animate={{ width: ["0%", "30%", "60%", "85%", "95%"] }}
                    transition={{
                      duration: 10,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      <NavBar />
    </main>
  );
}
