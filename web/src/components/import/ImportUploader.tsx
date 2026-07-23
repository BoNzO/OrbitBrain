"use client";
import { useState, useRef } from "react";

interface Props {
  onContent: (content: string, source: string) => void;
  isProcessing: boolean;
}

export function ImportUploader({ onContent, isProcessing }: Props) {
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    const text = await file.text();
    const source = file.name.endsWith(".enex")
      ? "apple_notes_enex"
      : file.name.endsWith(".html")
        ? "html"
        : "txt";
    onContent(text, source);
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f) handleFile(f);
        }}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl px-6 py-10 text-center cursor-pointer transition-colors
          ${
            dragging
              ? "border-brand-600/60 bg-brand-950/30"
              : "border-void-700/30 hover:border-brand-800/30"
          }`}
      >
        <div className="text-4xl text-gray-600/50 mb-3">↑</div>
        <p className="font-display text-brand-400/70 text-sm tracking-widest">
          Trascina il file qui
        </p>
        <p className="font-body text-gray-600/40 text-xs mt-2">
          .enex · .html · .txt
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".enex,.html,.txt"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
      </div>

      <div className="relative">
        <p className="font-body text-gray-600/40 text-xs text-center mb-2">
          oppure incolla direttamente
        </p>
        <textarea
          rows={6}
          placeholder="Incolla le tue note qui..."
          disabled={isProcessing}
          className="w-full bg-void-800/40 border border-void-700/20 rounded-2xl px-4 py-3
            text-blue-100 font-body text-sm focus:outline-none resize-none"
          onBlur={(e) => {
            if (e.target.value.trim().length > 20)
              onContent(e.target.value, "txt");
          }}
        />
      </div>
    </div>
  );
}
