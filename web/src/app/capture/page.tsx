"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useCapture } from "@/hooks/useCapture";
import { useHaptic } from "@/hooks/useHaptic";
import { CaptureField } from "@/components/capture/CaptureField";
import { NavBar } from "@/components/ui/NavBar";
import { api } from "@/lib/api";

const IMAGE_LOADING_MSGS = [
  "Analizzo l'immagine...",
  "Identifico il contenuto...",
  "Estraggo il testo...",
  "Comprendo il contesto...",
  "Creo la nota...",
];

export default function CapturePage() {
  const { submit, sending, captureState } = useCapture();
  const router = useRouter();
  const haptic = useHaptic();
  const fileRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [processingMsgIdx, setProcessingMsgIdx] = useState(0);
  const [doneState, setDoneState] = useState<"created" | "skipped" | null>(
    null,
  );
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const processingRef = useRef(false);

  const processImage = useCallback(
    async (base64: string, mimeType: string) => {
      if (processingRef.current) return;
      processingRef.current = true;
      setImagePreview("data:" + mimeType + ";base64," + base64);
      setProcessing(true);
      setDoneState(null);
      setProcessingMsgIdx(0);

      haptic.medium();
      try {
        const result = (await api.captures.createFromImage({
          imageBase64: base64,
          mimeType,
          source: "screenshot",
        })) as { skipped?: boolean };
        setDoneState(result.skipped ? "skipped" : "created");
        if (!result.skipped) haptic.medium();
      } catch {
        setDoneState("skipped");
      } finally {
        setProcessing(false);
        processingRef.current = false;
      }
    },
    [haptic],
  );

  useEffect(() => {
    if (!processing) return;
    const interval = setInterval(() => {
      setProcessingMsgIdx((i) =>
        Math.min(i + 1, IMAGE_LOADING_MSGS.length - 1),
      );
    }, 3000);
    return () => clearInterval(interval);
  }, [processing]);

  useEffect(() => {
    if (!doneState) return;
    const t = setTimeout(
      () => {
        setDoneState(null);
        setImagePreview(null);
        setProcessingMsgIdx(0);
      },
      doneState === "created" ? 2000 : 1500,
    );
    return () => clearTimeout(t);
  }, [doneState]);

  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onloadend = () => {
        const b64 = (reader.result as string).split(",")[1];
        processImage(b64, file.type);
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
            const b64 = (reader.result as string).split(",")[1];
            processImage(b64, file.type);
          };
          reader.readAsDataURL(file);
          return;
        }
      }
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [processImage]);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file?.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const b64 = (reader.result as string).split(",")[1];
          processImage(b64, file.type);
        };
        reader.readAsDataURL(file);
      }
    },
    [processImage],
  );

  async function handleSubmit(rawText: string) {
    await submit(rawText);
    if (captureState !== "analyzing_link") {
      router.push("/solar-system");
    }
  }

  const showPreview = imagePreview && (processing || doneState);

  return (
    <main
      className="min-h-dvh bg-void-950 pb-24"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-brand-300/30 text-xs tracking-[0.4em] uppercase">
          cattura
        </h1>
        <p className="font-body text-gray-500/40 text-xs mt-1">
          Testo, link, screenshot — trascina, incolla o carica
        </p>
      </div>

      <div className="px-4">
        <CaptureField
          onSubmit={handleSubmit}
          sending={sending}
          placeholder="Cosa hai in mente? Puoi anche incollare un link..."
        />
      </div>

      <AnimatePresence>
        {showPreview && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mx-4 mt-5 rounded-2xl border border-void-700/25 bg-void-800/30 overflow-hidden"
          >
            <div className="flex items-center justify-center p-4 bg-void-900/40">
              <img
                src={imagePreview!}
                alt=""
                className="max-h-48 rounded-xl object-contain"
              />
            </div>
            <div className="flex items-center gap-3 px-4 py-3 border-t border-void-700/15">
              <span
                className={
                  "text-lg " +
                  (processing
                    ? "animate-pulse text-brand-400"
                    : doneState === "created"
                      ? "text-brand-400"
                      : "text-brand-400")
                }
              >
                {processing ? "◌" : doneState === "created" ? "◈" : "◇"}
              </span>
              <div className="flex-1">
                {processing && (
                  <p className="font-body text-brand-300/70 text-sm">
                    {IMAGE_LOADING_MSGS[processingMsgIdx]}
                  </p>
                )}
                {doneState === "created" && (
                  <p className="font-body text-brand-400 text-sm">
                    ✓ Nota creata con l'immagine
                  </p>
                )}
                {doneState === "skipped" && (
                  <p className="font-body text-brand-400 text-sm">
                    Nessun contenuto rilevato nell'immagine
                  </p>
                )}
              </div>
            </div>
            {processing && (
              <div className="h-0.5 bg-void-700">
                <motion.div
                  className="h-full bg-gradient-to-r from-brand-600 to-brand-400"
                  animate={{ width: ["20%", "60%", "90%"] }}
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-4 mt-5 flex justify-center gap-4">
        <label
          className="w-14 h-14 rounded-full border border-void-700/30 bg-void-800/30 text-brand-400
          hover:text-brand-400 transition-colors flex items-center justify-center cursor-pointer text-xl"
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
        <div className="flex items-center text-gray-600 text-xs font-body gap-3">
          <span>trascina</span>
          <span>·</span>
          <span>⌘V</span>
          <span>·</span>
          <span>carica</span>
        </div>
      </div>

      {/* Drop overlay */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-void-950/80 backdrop-blur-sm pointer-events-none"
          >
            <div className="rounded-3xl border-2 border-dashed border-brand-600/60 bg-brand-950/30 px-12 py-16">
              <p className="text-center text-5xl text-brand-400/70 animate-float">
                ◫
              </p>
              <p className="font-body text-brand-400/70 text-sm mt-3">
                Rilascia l'immagine qui
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {captureState === "analyzing_link" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-void-950/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center gap-4"
          >
            <div className="font-body text-brand-300 text-sm animate-pulse">
              Analizzo il link...
            </div>
            <div className="w-48 h-0.5 bg-void-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full"
                animate={{ width: ["0%", "95%"] }}
                transition={{ duration: 12, ease: "easeInOut" }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <NavBar />
    </main>
  );
}
