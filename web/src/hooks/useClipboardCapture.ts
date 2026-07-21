"use client";
import { useState, useCallback, useRef } from "react";
import { api } from "@/lib/api";
import { useHaptic } from "./useHaptic";

const MIN_CHARS = 40;
const MAX_CHARS = 2000;
const COOLDOWN_MS = 10_000;

function isValuable(text: string): boolean {
  if (text.length < MIN_CHARS) return false;
  if (/^https?:\/\/\S+$/.test(text.trim())) return false;
  if (/^\d[\d\s\-\+\(\)]{6,}$/.test(text.trim())) return false;
  if (/^[\w\-]+@[\w\-]+\.\w+$/.test(text.trim())) return false;
  return true;
}

export function useClipboardCapture() {
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [lastRead, setLastRead] = useState<string>("");
  const lastCheckTime = useRef(0);
  const haptic = useHaptic();

  const checkClipboard = useCallback(async () => {
    if (Date.now() - lastCheckTime.current < COOLDOWN_MS) return;
    lastCheckTime.current = Date.now();

    try {
      const text = await navigator.clipboard.readText();
      const trimmed = text.trim().slice(0, MAX_CHARS);

      if (trimmed === lastRead) return;
      if (!isValuable(trimmed)) return;

      setLastRead(trimmed);
      setPendingText(trimmed);
      haptic.medium();
    } catch {}
  }, [lastRead, haptic]);

  const confirmCapture = useCallback(async () => {
    if (!pendingText) return;
    try {
      await api.captures.create({
        rawText: pendingText,
        source: "clipboard",
      });
      setPendingText(null);
    } catch {}
  }, [pendingText]);

  const dismiss = useCallback(() => {
    setPendingText(null);
  }, []);

  return { pendingText, checkClipboard, confirmCapture, dismiss };
}
