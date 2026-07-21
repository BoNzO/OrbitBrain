"use client";
import { useRouter } from "next/navigation";
import { useCapture } from "@/hooks/useCapture";
import { CaptureField } from "@/components/capture/CaptureField";
import { NavBar } from "@/components/ui/NavBar";

export default function CapturePage() {
  const { submit, sending } = useCapture();
  const router = useRouter();

  async function handleSubmit(rawText: string) {
    await submit(rawText);
    router.push("/solar-system");
  }

  return (
    <main className="min-h-dvh bg-void-950 pb-24">
      <div className="px-6 pt-14 pb-6">
        <h1 className="font-display text-blue-300/30 text-xs tracking-[0.4em] uppercase">
          cattura
        </h1>
        <p className="font-body text-blue-700/40 text-xs mt-1">
          Un pensiero, un&apos;idea, qualcosa da ricordare
        </p>
      </div>

      <div className="px-4">
        <CaptureField onSubmit={handleSubmit} sending={sending} />
      </div>

      <NavBar />
    </main>
  );
}
