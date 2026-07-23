"use client";
import { useState } from "react";

const IOS_STEPS = [
  {
    n: 1,
    title: "Apri l'app Comandi",
    detail:
      "È pre-installata su iPhone. Se non la trovi, cercala nell'App Store.",
  },
  {
    n: 2,
    title: "Premi + in alto a destra",
    detail: "Per creare una nuova automazione.",
  },
  {
    n: 3,
    title: 'Seleziona "Crea automazione personale"',
    detail: 'Poi scegli "Screenshot" come trigger.',
  },
  {
    n: 4,
    title: 'Aggiungi azione "Ottieni testo da immagine"',
    detail: "Usa l'ultimo screenshot come input.",
  },
  {
    n: 5,
    title: 'Aggiungi azione "Ottieni contenuto URL"',
    detail: `URL: ${typeof window !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : "http://localhost:3001"}/captures/image\nMetodo: POST\nCorpo: {"imageBase64": "[screenshot base64]", "mimeType": "image/jpeg", "source": "screenshot"}`,
  },
  {
    n: 6,
    title: 'Disattiva "Chiedi prima di eseguire"',
    detail: "Altrimenti apparirà un prompt ogni volta.",
  },
];

const ANDROID_STEPS = [
  {
    n: 1,
    title: "Installa Tasker o MacroDroid",
    detail: "Sono app di automazione disponibili sul Play Store.",
  },
  {
    n: 2,
    title: 'Crea un trigger "Screenshot taken"',
    detail: "In Tasker: Event → Display → Screenshot.",
  },
  {
    n: 3,
    title: "Aggiungi azione HTTP POST",
    detail: `URL: ${typeof window !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : "http://localhost:3001"}/captures/image\nInvia il file screenshot come base64.`,
  },
];

export default function ScreenshotSetupPage() {
  const [platform, setPlatform] = useState<"ios" | "android">("ios");
  const steps = platform === "ios" ? IOS_STEPS : ANDROID_STEPS;

  return (
    <main className="min-h-dvh bg-void-950 px-6 pt-14 pb-24">
      <div className="max-w-md mx-auto">
        <h1 className="font-display text-brand-300/70 text-sm tracking-widest uppercase mb-1">
          cattura screenshot
        </h1>
        <p className="font-body text-gray-500 text-xs mb-8">
          Configura MIRROR per catturare automaticamente gli screenshot
        </p>

        <div className="flex gap-2 mb-8">
          {(["ios", "android"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPlatform(p)}
              className={`flex-1 py-2.5 font-display text-xs tracking-widest uppercase
                rounded-xl border transition-colors
                ${
                  platform === p
                    ? "border-brand-600/60 text-brand-300 bg-brand-900/20"
                    : "border-void-700/30 text-gray-500 hover:text-brand-500"
                }`}
            >
              {p === "ios" ? "iPhone" : "Android"}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-5">
          {steps.map((step) => (
            <div key={step.n} className="flex gap-4">
              <div
                className="w-6 h-6 rounded-full border border-brand-800/30
                flex items-center justify-center shrink-0 mt-0.5"
              >
                <span className="font-display text-brand-400 text-xs">
                  {step.n}
                </span>
              </div>
              <div>
                <p className="font-body text-gray-300 text-sm">{step.title}</p>
                <p className="font-body text-gray-500 text-xs mt-1 leading-relaxed whitespace-pre-wrap">
                  {step.detail}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 px-4 py-4 rounded-xl border border-void-700/20 bg-void-800/20">
          <p className="font-body text-gray-500 text-xs leading-relaxed">
            Una volta configurato, ogni screenshot che scatti verrà analizzato
            automaticamente. Se contiene testo o informazioni strutturate,
            sentirai una doppia vibrazione — è MIRROR che ha catturato il
            pensiero.
          </p>
        </div>
      </div>
    </main>
  );
}
