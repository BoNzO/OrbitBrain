"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { PageDots } from "@/components/ui/page-dots";
import { StepBadge } from "@/components/ui/step-badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ProcessSteps } from "@/components/ui/process-steps";
import { PrivacyBox } from "@/components/ui/privacy-box";
import { PlanetVisual } from "@/components/visuals/planet-visual";
import { ParticleCluster } from "@/components/visuals/particle-cluster";
import { SolarSystemVisual } from "@/components/visuals/solar-system-visual";
import { GalaxyCenter } from "@/components/visuals/galaxy-center";
import { NavBar } from "@/components/ui/NavBar";

const INTRO_FEATURES = [
  {
    icon: "◈",
    title: "Importa la tua storia cognitiva",
    desc: "Porta tutto il tuo passato digitale in un unico luogo.",
  },
  {
    icon: "◇",
    title: "Il motore semantico capisce per te",
    desc: "Connessioni, temi, pattern — il sistema legge tra le righe.",
  },
  {
    icon: "◎",
    title: "I pianeti evolvono con te",
    desc: "Ogni Mondo cresce e si trasforma mentre tu pensi.",
  },
  {
    icon: "★",
    title: "Tu ti concentri solo su ciò che conta",
    desc: "Niente cartelle, niente tag. Solo pensieri puri.",
  },
];

const PROCESS_STEPS = [
  {
    number: 1,
    title: "Lettura contenuto",
    subtitle: "Analizzo ogni nota e ogni pensiero che hai salvato.",
  },
  {
    number: 2,
    title: "Analisi semantica",
    subtitle: "Trovo connessioni, temi ricorrenti e pattern nascosti.",
  },
  {
    number: 3,
    title: "Rilevamento temi",
    subtitle: "Identifico i tuoi Mondi cognitivi in modo automatico.",
  },
  {
    number: 4,
    title: "Creazione pianeti",
    subtitle: "Ogni Mondo diventa un pianeta nel tuo sistema solare.",
  },
  {
    number: 5,
    title: "Universo pronto",
    subtitle: "Il tuo spazio cognitivo è vivo e pronto per esplorarlo.",
  },
];

const STEPS = [
  { id: "welcome" },
  { id: "intro" },
  { id: "import" },
  { id: "progress" },
  { id: "analysis" },
  { id: "completion" },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const router = useRouter();

  function next() {
    if (step < STEPS.length - 1) setStep(step + 1);
    else router.push("/solar-system");
  }

  function skip() {
    router.push("/solar-system");
  }

  const variants = {
    enter: { opacity: 0, y: 20 },
    center: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
  };

  return (
    <main className="min-h-dvh bg-[#06060e] flex flex-col">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="flex-1 flex flex-col"
        >
          {/* Step 1 - Welcome */}
          {step === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6">
              <div className="relative">
                <PlanetVisual size={180} />
                <div className="absolute -inset-10 rounded-full bg-gradient-to-b from-brand-600/5 to-transparent blur-3xl" />
              </div>
              <div>
                <p
                  className="font-display text-5xl text-white tracking-logo mb-3"
                  style={{ textShadow: "0 0 40px rgba(139,92,246,0.3)" }}
                >
                  MIRROR
                </p>
                <p className="font-display text-gray-500 text-xs tracking-wider max-w-xs leading-loose">
                  Mental Input &amp; Reflection Router
                </p>
                <p className="font-body text-gray-600 text-xs mt-3 max-w-[250px] leading-relaxed">
                  La tua mente. Mappata. Compresa. Riflessa.
                </p>
              </div>
              <Button onClick={next} size="lg">
                Inizia il viaggio
              </Button>
              <button
                onClick={skip}
                className="font-body text-gray-600 text-xs hover:text-gray-400 transition-colors"
              >
                Ho già un account
              </button>
            </div>
          )}

          {/* Step 2 - Intro */}
          {step === 1 && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-8">
              <StepBadge number={2} />
              <div>
                <p className="font-display text-xl text-white tracking-wider mb-3">
                  Scopri cos&apos;è MIRROR
                </p>
                <p className="font-body text-gray-500 text-xs max-w-[280px] leading-relaxed">
                  E cosa farà per te.
                </p>
              </div>
              <div className="flex flex-col gap-3 w-full max-w-sm">
                {INTRO_FEATURES.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 px-4 py-3 rounded-xl border border-brand-900/15 bg-void-900/30"
                  >
                    <div className="w-8 h-8 rounded-lg border border-brand-800/30 flex items-center justify-center text-brand-400 text-sm shrink-0">
                      {f.icon}
                    </div>
                    <div className="text-left">
                      <p className="font-display text-gray-200 text-xs tracking-wide">
                        {f.title}
                      </p>
                      <p className="font-body text-gray-600 text-[10px] mt-0.5">
                        {f.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <Button onClick={next} size="md">
                Avanti
              </Button>
              <button
                onClick={skip}
                className="font-body text-gray-600 text-[10px] hover:text-gray-400 transition-colors"
              >
                Salta introduzione
              </button>
            </div>
          )}

          {/* Step 3 - Import */}
          {step === 2 && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6">
              <StepBadge number={3} />
              <div>
                <p className="font-display text-xl text-white tracking-wider mb-3">
                  Importa le tue note da Apple Notes
                </p>
                <p className="font-body text-gray-500 text-xs max-w-[300px] leading-relaxed">
                  Porta qui tutta la tua storia cognitiva. L&apos;AI analizzerà
                  il contenuto e costruirà il tuo universo semantico.
                </p>
              </div>
              {/* Apple Notes icon */}
              <div
                className="w-20 h-20 rounded-2xl bg-gradient-to-br from-yellow-400 via-yellow-500 to-orange-400
                flex items-center justify-center shadow-xl shadow-orange-500/30 relative overflow-hidden"
              >
                <div className="absolute inset-2 rounded-lg bg-white/90 flex flex-col gap-1 p-2.5">
                  <div className="h-1 w-12 rounded-full bg-gray-300 mx-auto" />
                  <div className="h-1 w-16 rounded-full bg-gray-200 mt-2" />
                  <div className="h-1 w-14 rounded-full bg-gray-200 mt-1" />
                  <div className="h-1 w-10 rounded-full bg-gray-200 mt-1" />
                </div>
                <div className="absolute top-0 left-0 right-0 h-2 bg-yellow-300 rounded-t-2xl" />
              </div>
              <PrivacyBox className="max-w-sm" />
              <Button onClick={next} size="md">
                Importa da Apple Notes
              </Button>
              <button
                onClick={next}
                className="font-body text-gray-600 text-xs hover:text-gray-400 transition-colors"
              >
                Lo farò dopo
              </button>
            </div>
          )}

          {/* Step 4 - Progress */}
          {step === 3 && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6">
              <StepBadge number={4} />
              <ParticleCluster className="rounded-full" />
              <div>
                <p className="font-display text-lg text-white tracking-wider mb-2">
                  Importazione in corso
                </p>
                <p className="font-body text-gray-400 text-xs max-w-[280px] leading-relaxed">
                  Stiamo leggendo, comprendendo e organizzando il tuo universo
                  cognitivo.
                </p>
              </div>
              <div className="w-full max-w-xs">
                <ProgressBar
                  value={78}
                  label="Analisi delle note in corso..."
                />
              </div>
              <button
                onClick={skip}
                className="font-body text-gray-600 text-xs hover:text-gray-400 transition-colors"
              >
                Annulla
              </button>
            </div>
          )}

          {/* Step 5 - Analysis */}
          {step === 4 && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6">
              <StepBadge number={5} />
              <SolarSystemVisual />
              <div>
                <p className="font-display text-lg text-white tracking-wider mb-2">
                  Il tuo universo è quasi pronto
                </p>
                <p className="font-body text-gray-400 text-xs max-w-[280px] leading-relaxed">
                  Sto mappando i tuoi mondi cognitivi...
                </p>
              </div>
              <div className="w-full max-w-xs">
                <ProgressBar
                  value={94}
                  label="Identifico connessioni, temi ricorrenti e aree di significato."
                />
              </div>
              <button
                onClick={skip}
                className="font-body text-gray-600 text-xs hover:text-gray-400 transition-colors"
              >
                Annulla
              </button>
            </div>
          )}

          {/* Step 6 - Completion */}
          {step === 5 && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6">
              <GalaxyCenter size={180} />
              <div>
                <p className="font-display text-2xl text-white tracking-wider mb-2">
                  Benvenuto nel tuo universo
                </p>
                <p className="font-body text-gray-400 text-sm mb-1">
                  Il sistema è pronto.
                </p>
                <p className="font-body text-gray-500 text-xs">
                  Esplora i tuoi pianeti.
                </p>
              </div>
              <Button onClick={() => router.push("/solar-system")} size="lg">
                Esplora Universo
              </Button>
              <button
                onClick={() => router.push("/capture")}
                className="font-body text-gray-600 text-xs hover:text-gray-400 transition-colors"
              >
                Fai un tour guidato
              </button>

              {/* Behind the scenes */}
              <div className="w-full max-w-sm mt-4">
                <ProcessSteps steps={PROCESS_STEPS} />
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Page dots + skip */}
      <div className="flex flex-col items-center gap-4 pb-10 pt-4">
        <PageDots total={STEPS.length} active={step} />
        {step > 0 && step < STEPS.length - 1 && (
          <button
            onClick={skip}
            className="font-body text-gray-700 text-[10px] hover:text-gray-500 transition-colors"
          >
            Salta
          </button>
        )}
      </div>
    </main>
  );
}
