"use client";
import { useEffect, useRef } from "react";

export function NebulaWaiting() {
  return (
    <div className="relative flex items-center justify-center w-48 h-48">
      <div className="absolute inset-0 rounded-full bg-brand-950/30 animate-nebula-pulse blur-3xl" />
      <div className="absolute inset-8 rounded-full bg-blue-800/8 animate-nebula-pulse [animation-delay:1s] blur-xl" />
      <div
        className="text-7xl animate-float text-brand-400/40"
        style={{ filter: "drop-shadow(0 0 24px #5a8aff44)" }}
      >
        ◎
      </div>
    </div>
  );
}
