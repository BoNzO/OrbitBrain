"use client";
import { useState, useRef, useCallback } from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { PlanetCanvas } from "./PlanetCanvas";
import { useHaptic } from "@/hooks/useHaptic";
import type { Planet } from "@/lib/types";

interface Props {
  planet: Planet;
  onSplit?: (planet: Planet) => void;
}

type SplitState = "idle" | "stretching" | "holding" | "splitting" | "snapping";

const SPLIT_HOLD_MS = 3000;
const STRETCH_THRESHOLD = 120;

export function PlanetPinchSplit({ planet, onSplit }: Props) {
  const [state, setState] = useState<SplitState>("idle");
  const [showUndo, setShowUndo] = useState(false);
  const [splitDone, setSplitDone] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const stretchX = useMotionValue(0);
  const holdTimer = useRef<ReturnType<typeof setInterval>>();
  const haptic = useHaptic();

  const glowColor = planet.genome?.visual_dna.palette.glow ?? "#5a8aff";
  const scaleX = useTransform(stretchX, [0, 200], [1, 1.9]);
  const scaleY = useTransform(stretchX, [0, 200], [1, 0.55]);
  const opacity = useTransform(stretchX, [0, STRETCH_THRESHOLD], [1, 0.65]);

  const startHoldCountdown = useCallback(() => {
    const start = Date.now();
    return setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / SPLIT_HOLD_MS, 1);
      setHoldProgress(progress);
      if (elapsed % 600 < 50) haptic.light();
      if (elapsed >= SPLIT_HOLD_MS) {
        clearInterval(holdTimer.current);
        setState("splitting");
        haptic.medium();
        setShowUndo(true);
        setTimeout(() => {
          setShowUndo(false);
          setSplitDone(true);
          onSplit?.(planet);
        }, 5000);
      }
    }, 50);
  }, [planet, haptic, onSplit]);

  const handleDragStart = () => {
    setState("stretching");
    haptic.light();
  };

  const handleDrag = (_: unknown, info: { offset: { x: number } }) => {
    const stretch = Math.abs(info.offset.x);
    stretchX.set(stretch);
    if (stretch > STRETCH_THRESHOLD && state === "stretching") {
      setState("holding");
      holdTimer.current = startHoldCountdown();
    }
  };

  const handleDragEnd = () => {
    clearInterval(holdTimer.current);
    if (holdProgress < 1) {
      setState("snapping");
      setHoldProgress(0);
      haptic.snap();
      animate(stretchX, 0, {
        type: "spring",
        stiffness: 900,
        damping: 22,
        onComplete: () => setState("idle"),
      });
    }
  };

  if (splitDone) {
    return (
      <div className="flex flex-col items-center gap-8">
        <div className="flex gap-16 items-end">
          {[0, 1].map((i) => (
            <motion.div
              key={i}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.2, type: "spring" }}
              className="text-5xl animate-float"
              style={{ animationDelay: `${i * 0.5}s` }}
            >
              ◎
            </motion.div>
          ))}
        </div>
        <p className="font-display text-brand-400/60 text-sm tracking-widest">
          due nebulose
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center gap-6">
      <motion.div
        drag="x"
        dragConstraints={{ left: -180, right: 180 }}
        dragElastic={0.05}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        style={{ scaleX, scaleY, opacity }}
        className="cursor-grab active:cursor-grabbing"
      >
        <PlanetCanvas planet={planet} size={160} scale={2.5} />
      </motion.div>

      {state === "stretching" && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="font-body text-brand-400 text-xs"
        >
          continua a tirare...
        </motion.p>
      )}

      {state === "holding" && holdProgress < 1 && (
        <div className="flex flex-col items-center gap-2">
          <div className="w-32 h-0.5 bg-void-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{
                width: `${holdProgress * 100}%`,
                backgroundColor: glowColor,
              }}
            />
          </div>
          <p className="font-body text-brand-500 text-xs">tieni ancora...</p>
        </div>
      )}

      {showUndo && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            setShowUndo(false);
            setSplitDone(false);
            setState("idle");
            setHoldProgress(0);
            animate(stretchX, 0);
          }}
          className="font-display text-brand-400 text-sm tracking-widest
            py-2 px-5 border border-brand-800/30 rounded-xl hover:border-blue-600 transition-colors"
        >
          ↩ annulla
        </motion.button>
      )}

      {state === "idle" && (
        <p className="font-body text-gray-600 text-xs text-center max-w-[200px]">
          tira il pianeta per separarlo in due nebulose
        </p>
      )}
    </div>
  );
}
