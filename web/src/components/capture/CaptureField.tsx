"use client";
import { useState } from "react";

interface Props {
  onSubmit: (rawText: string) => void;
  sending: boolean;
  placeholder?: string;
}

export function CaptureField({ onSubmit, sending, placeholder }: Props) {
  const [text, setText] = useState("");

  function handleSubmit() {
    if (!text.trim() || sending) return;
    onSubmit(text);
    setText("");
  }

  return (
    <div className="flex flex-col gap-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) =>
          e.key === "Enter" &&
          !e.shiftKey &&
          (e.preventDefault(), handleSubmit())
        }
        placeholder={placeholder ?? "Cosa ti passa per la mente?"}
        rows={4}
        className="w-full bg-void-800/50 border border-void-700/30 rounded-2xl px-4 py-4
          text-blue-100 font-body text-sm focus:outline-none focus:border-brand-600/50 resize-none"
      />
      {text.trim() && (
        <button
          onClick={handleSubmit}
          disabled={sending}
          className="self-end px-6 py-2 font-display text-xs tracking-widest text-brand-300
            border border-brand-800/30 rounded-lg hover:border-brand-600/70 transition-all disabled:opacity-50"
        >
          {sending ? "..." : "invia"}
        </button>
      )}
    </div>
  );
}
