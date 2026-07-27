"use client";
import { useState } from "react";

interface Props {
  onSubmit: (rawText: string) => void;
  sending?: boolean;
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
        className="w-full bg-card border border-line/20 rounded-2xl px-4 py-4
          text-ink-hi placeholder-ink-low/50 font-body text-sm focus:outline-none focus:border-violet/30 resize-none"
      />
      {text.trim() && (
        <button
          onClick={handleSubmit}
          disabled={sending}
          className="self-end px-6 py-2 text-sm font-semibold text-violet-mid
            border border-violet/30 rounded-lg hover:border-violet/60 transition-all disabled:opacity-40"
        >
          {sending ? "..." : "invia"}
        </button>
      )}
    </div>
  );
}
