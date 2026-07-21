"use client";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { useCapture } from "@/hooks/useCapture";
import { useHaptic } from "@/hooks/useHaptic";
import { CaptureField } from "@/components/capture/CaptureField";
import { NavBar } from "@/components/ui/NavBar";
import { api } from "@/lib/api";

export default function CapturePage() {
  const { submit, sending } = useCapture();
  const router = useRouter();
  const haptic = useHaptic();
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(rawText: string) {
    await submit(rawText);
    router.push("/solar-system");
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = (reader.result as string).split(",")[1];
      haptic.medium();
      const result = (await api.captures.createFromImage({
        imageBase64: base64,
        mimeType: file.type,
        source: "share",
      })) as { skipped?: boolean };
      if (!result.skipped) {
        setTimeout(() => router.push("/solar-system"), 800);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-blue-300/30 text-xs tracking-[0.4em] uppercase">
          cattura
        </h1>
        <p className="font-body text-blue-700/40 text-xs mt-1">
          Un pensiero, un&apos;idea, un link, una foto
        </p>
      </div>

      <div className="px-4">
        <CaptureField
          onSubmit={handleSubmit}
          sending={sending}
          placeholder="Cosa hai in mente? Puoi anche incollare un link..."
        />
      </div>

      <div className="px-4 mt-4 flex justify-center">
        <label
          className="w-14 h-14 rounded-full border border-blue-900/30
            bg-void-800/30 text-blue-600 hover:text-blue-400 transition-colors
            flex items-center justify-center cursor-pointer text-xl"
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
          ◫
        </label>
      </div>

      <NavBar />
    </main>
  );
}
