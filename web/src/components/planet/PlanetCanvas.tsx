"use client";
import { useEffect, useRef, useState } from "react";
import { PlanetAnimator } from "@/lib/animator";
import type { Planet } from "@/lib/types";

interface Props {
  planet: Planet;
  size?: number;
  scale?: number;
  className?: string;
  color?: string;
}

export function PlanetCanvas({
  planet,
  size = 128,
  scale = 2,
  className = "",
  color,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animatorRef = useRef<PlanetAnimator | null>(null);
  const [loaded, setLoaded] = useState(false);

  const sprite = planet.stage_sprites[planet.stage];
  const glowColor =
    color ?? planet.genome?.visual_dna.palette.glow ?? "#5B8DEF";
  const hasRings = planet.genome?.visual_dna.ring_system ?? false;

  useEffect(() => {
    if (!sprite || !canvasRef.current) return;
    const animator = new PlanetAnimator({
      spritesheetUrl: sprite.spritesheet_url,
      frameCount: sprite.frame_count,
      frameWidth: sprite.frame_width,
      frameHeight: sprite.frame_height,
      fps: sprite.animation_fps,
    });
    animator
      .load()
      .then(() => {
        if (canvasRef.current) {
          animator.start(canvasRef.current, scale);
          setLoaded(true);
        }
      })
      .catch(console.error);
    animatorRef.current = animator;
    return () => animator.stop();
  }, [sprite?.spritesheet_url, scale]);

  const opacityByOrbit = Math.max(0.3, 1 - planet.orbital_distance * 0.6);

  return (
    <div
      className={`relative flex items-center justify-center ${className}`}
      style={
        {
          width: size,
          height: size,
          "--planet-glow": glowColor,
        } as React.CSSProperties
      }
      role="img"
      aria-label={`${planet.name} — ${planet.stage}`}
    >
      {loaded && (
        <div
          className="absolute inset-0 rounded-full blur-2xl opacity-15 animate-pulse-glow"
          style={{ backgroundColor: glowColor }}
        />
      )}

      {loaded && hasRings && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className="absolute border border-blue-400/20 rounded-full"
            style={{
              width: size * 1.6,
              height: size * 0.25,
              transform: "rotateX(75deg)",
            }}
          />
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="relative z-10 transition-opacity duration-700"
        style={{
          opacity: loaded ? opacityByOrbit : 0,
          imageRendering: "pixelated",
        }}
      />

      {!loaded && (
        <div
          className="absolute inset-0 flex items-center justify-center animate-nebula-pulse"
          style={{ color: glowColor, fontSize: size * 0.35 }}
        >
          ◎
        </div>
      )}
    </div>
  );
}
