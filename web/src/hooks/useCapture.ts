import { useState } from "react";
import { api } from "@/lib/api";

export function useCapture() {
  const [sending, setSending] = useState(false);

  async function submit(rawText: string) {
    setSending(true);
    try {
      await api.captures.create({ rawText, source: "text" });
    } finally {
      setSending(false);
    }
  }

  return { submit, sending };
}
