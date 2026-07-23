"use client";
import { useRef, ReactNode } from "react";
import { useTwoFingerRotation } from "@/hooks/useTwoFingerRotation";
import { useHaptic } from "@/hooks/useHaptic";

interface Props {
  frontContent: ReactNode;
  backContent: ReactNode;
  rotation?: number;
  className?: string;
}

export function PeriscopeView({
  frontContent,
  backContent,
  rotation: externalRotation,
  className = "",
}: Props) {
  const haptic = useHaptic();
  const peekedRef = useRef(false);

  const {
    rotation: internalRotation,
    isPeeking,
    handlers,
  } = useTwoFingerRotation((nowPeeking) => {
    if (nowPeeking && !peekedRef.current) {
      haptic.light();
      peekedRef.current = true;
    } else if (!nowPeeking) {
      peekedRef.current = false;
    }
  });

  const rotation = externalRotation ?? internalRotation;

  return (
    <div
      className={`relative select-none ${className}`}
      style={{ perspective: "1000px" }}
      {...handlers}
    >
      <div
        className="relative w-full"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${rotation}deg)`,
          transition:
            rotation === 0
              ? "transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)"
              : "none",
        }}
      >
        <div
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
        >
          {frontContent}
        </div>

        <div
          className="absolute inset-0 bg-void-900 rounded-2xl border border-void-700/20"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateX(180deg)",
            opacity: isPeeking ? 1 : 0,
            transition: "opacity 0.15s ease",
          }}
        >
          {backContent}
        </div>
      </div>

      {rotation === 0 && (
        <div
          className="absolute bottom-2 left-1/2 -translate-x-1/2
          flex items-center gap-1 pointer-events-none"
        >
          <div className="w-3 h-px bg-blue-900/40" />
          <div className="w-1 h-1 rounded-full bg-brand-800/20" />
          <div className="w-3 h-px bg-blue-900/40" />
        </div>
      )}
    </div>
  );
}
