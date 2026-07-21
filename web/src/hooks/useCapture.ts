"use client";
import { useState } from "react";
import { api } from "@/lib/api";

export function useCapture() {
  const [sending, setSending] = useState(false);

  const URL_REGEX = /^https?:\/\/[^\s]{4,}$/;

  async function submit(rawText: string) {
    if (!rawText.trim()) return;
    setSending(true);
    try {
      if (URL_REGEX.test(rawText.trim())) {
        await api.captures.createFromUrl(rawText.trim());
      } else {
        await api.captures.create({ rawText, source: "text" });
      }
    } finally {
      setSending(false);
    }
  }

  return { submit, sending };
}
