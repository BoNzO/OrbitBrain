"use client";
import { useState } from "react";
import { api } from "@/lib/api";

export type CaptureState = "idle" | "submitting" | "analyzing_link" | "done";

export function useCapture() {
  const [sending, setSending] = useState(false);
  const [captureState, setCaptureState] = useState<CaptureState>("idle");

  const URL_REGEX = /^https?:\/\/[^\s]{4,}$/;

  async function submit(rawText: string) {
    if (!rawText.trim()) return;
    setSending(true);

    const isUrl = URL_REGEX.test(rawText.trim());
    if (isUrl) setCaptureState("analyzing_link");
    else setCaptureState("submitting");

    try {
      if (isUrl) {
        await api.captures.createFromUrl(rawText.trim());
      } else {
        await api.captures.create({ rawText, source: "text" });
      }
      setCaptureState("done");
    } finally {
      setSending(false);
    }
  }

  return { submit, sending, captureState };
}
