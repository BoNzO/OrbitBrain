"use client";
import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useClipboardCapture } from "@/hooks/useClipboardCapture";

export function ClipboardWatcher() {
  const { pendingText, checkClipboard, confirmCapture, dismiss } =
    useClipboardCapture();

  useEffect(() => {
    const handleFocus = () => checkClipboard();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") checkClipboard();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [checkClipboard]);

  return (
    <AnimatePresence>
      {pendingText && (
        <motion.div
          key="clipboard-toast"
          initial={{ opacity: 0, y: 60, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 500, damping: 35 }}
          className="fixed bottom-20 left-4 right-4 z-40
            bg-void-800 border border-void-700/30 rounded-2xl
            px-4 py-3 shadow-2xl"
        >
          <p className="font-body text-brand-300/80 text-sm leading-relaxed line-clamp-2 mb-3">
            {pendingText}
          </p>
          <div className="flex gap-2">
            <button
              onClick={confirmCapture}
              className="flex-1 py-2 font-display text-xs tracking-widest
                text-brand-300 border border-brand-800/30 rounded-xl
                hover:border-brand-600/70 transition-colors"
            >
              cattura
            </button>
            <button
              onClick={dismiss}
              className="px-4 py-2 font-body text-xs text-gray-500
                hover:text-brand-500 transition-colors"
            >
              ignora
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
