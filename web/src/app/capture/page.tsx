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
  const [pendingImage, setPendingImage] = useState<{
    base64: string;
    mimeType: string;
  } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [processingMsgIdx, setProcessingMsgIdx] = useState(0);
  const [doneState, setDoneState] = useState<"created" | "skipped" | null>(
    null,
  );
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const processingRef = useRef(false);

  // Avvia processamento immagine
  const processImage = useCallback(
    async (base64: string, mimeType: string) => {
      if (processingRef.current) return;
      processingRef.current = true;
      setPendingImage({ base64, mimeType });
      setImagePreview(`data:${mimeType};base64,${base64}`);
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

        if (result.skipped) {
          setDoneState("skipped");
        } else {
          setDoneState("created");
          haptic.medium();
        }
      } catch {
        setDoneState("skipped");
      } finally {
        setProcessing(false);
        processingRef.current = false;
      }
    },
    [haptic],
  );

  // Messaggi rotanti durante processing
  useEffect(() => {
    if (!processing) return;
    const interval = setInterval(() => {
      setProcessingMsgIdx((i) =>
        Math.min(i + 1, IMAGE_LOADING_MSGS.length - 1),
      );
    }, 3000);
    return () => clearInterval(interval);
  }, [processing]);

  // Auto-clear dopo done/skipped
  useEffect(() => {
    if (!doneState) return;
    const t = setTimeout(
      () => {
        setDoneState(null);
        setPendingImage(null);
        setImagePreview(null);
        setProcessingMsgIdx(0);
      },
      doneState === "created" ? 2000 : 1500,
    );
    return () => clearTimeout(t);
  }, [doneState]);

  // Upload file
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

  // Paste immagine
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

  // Drag & drop
  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file?.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = (reader.result as string).split(",")[1];
          processImage(base64, file.type);
        };
        reader.readAsDataURL(file);
      }
    },
    [processImage],
  );

  // Submit testo/link
  async function handleSubmit(rawText: string) {
    await submit(rawText);
    if (captureState !== "analyzing_link") {
      router.push("/solar-system");
    }
  }

  // Cosa mostrare nel box di preview/stato
  const showPreview = imagePreview && (processing || doneState);
  const icon = processing
    ? "◌"
    : doneState === "created"
      ? "◈"
      : doneState === "skipped"
        ? "◇"
        : "◎";

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-blue-300/30 text-xs tracking-[0.4em] uppercase">
          cattura
        </h1>
        <p className="font-body text-blue-700/40 text-xs mt-1">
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

      {/* Box preview immagine + stato processing */}
      <AnimatePresence>
        {showPreview && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mx-4 mt-5 rounded-2xl border border-blue-900/25 bg-void-800/30 overflow-hidden"
          >
            {/* Preview immagine */}
            <div className="flex items-center justify-center p-4 bg-void-900/40">
              <img
                src={imagePreview!}
                alt="anteprima"
                className="max-h-48 rounded-xl object-contain"
              />
            </div>

            {/* Barra di stato */}
            <div className="flex items-center gap-3 px-4 py-3 border-t border-blue-900/15">
              <span
                className={`text-lg ${processing ? "animate-pulse text-blue-400" : doneState === "created" ? "text-blue-400" : "text-blue-600"}`}
              >
                {icon}
              </span>
              <div className="flex-1">
                {processing && (
                  <p className="font-body text-blue-300/70 text-sm">
                    {IMAGE_LOADING_MSGS[processingMsgIdx]}
                  </p>
                )}
                {doneState === "created" && (
                  <p className="font-body text-blue-400 text-sm">
                    ✓ Nota creata con l'immagine
                  </p>
                )}
                {doneState === "skipped" && (
                  <p className="font-body text-blue-600 text-sm">
                    Nessun contenuto rilevato nell&apos;immagine
                  </p>
                )}
              </div>
            </div>

            {/* Barra progresso (solo durante processing) */}
            {processing && (
              <div className="h-0.5 bg-void-700">
                <motion.div
                  className="h-full bg-blue-500/60"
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

      {/* Pulsanti upload */}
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
        <div className="flex items-center text-blue-800 text-xs font-body gap-3">
          <span>trascina</span>
          <span>·</span>
          <span>⌘V</span>
          <span>·</span>
          <span>carica</span>
        </div>
      </div>

      {/* Drop zone invisibile per tutta la pagina */}
      <div
        className="fixed inset-0 z-30 pointer-events-none"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      />

      {/* Drop zone overlay */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-void-950/80 backdrop-blur-sm"
          >
            <div className="rounded-3xl border-2 border-dashed border-blue-500/60 bg-blue-900/10 px-12 py-16">
              <p className="text-center text-5xl text-blue-400/70 animate-float">
                ◫
              </p>
              <p className="font-body text-blue-400/70 text-sm mt-3">
                Rilascia l'immagine qui
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sovrascrivi il loading per URL (da useCapture) */}
      <AnimatePresence>
        {captureState === "analyzing_link" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-void-950/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center gap-4"
          >
            <div className="font-body text-blue-300 text-sm animate-pulse">
              Analizzo il link...
            </div>
            <div className="w-48 h-0.5 bg-void-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-blue-500/60 rounded-full"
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
