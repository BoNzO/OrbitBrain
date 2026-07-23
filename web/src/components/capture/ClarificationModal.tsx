"use client";
import { useState } from "react";

interface Props {
  question: string;
  onAnswer: (answer: string) => void;
  onDismiss: () => void;
}

export function ClarificationModal({ question, onAnswer, onDismiss }: Props) {
  const [text, setText] = useState("");

  return (
    <div className="fixed inset-0 bg-void-950/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-void-800 border border-void-700/30 rounded-2xl px-6 py-8 max-w-sm w-full mx-4">
        <p className="font-display text-gray-300 text-sm mb-4">{question}</p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          className="w-full bg-void-900/50 border border-void-700/30 rounded-xl px-3 py-2
            text-blue-100 text-sm focus:outline-none resize-none"
          autoFocus
        />
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => onAnswer(text)}
            disabled={!text.trim()}
            className="flex-1 py-2 font-display text-xs tracking-widest text-brand-300
              border border-brand-800/30 rounded-lg disabled:opacity-50"
          >
            rispondi
          </button>
          <button
            onClick={onDismiss}
            className="py-2 px-4 font-body text-xs text-gray-600 hover:text-gray-500"
          >
            salta
          </button>
        </div>
      </div>
    </div>
  );
}
