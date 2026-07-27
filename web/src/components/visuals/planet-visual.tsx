"use client";
import { useEffect, useRef } from "react";

interface Props {
  size?: number;
  color?: string;
  className?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16),
      ]
    : [108, 93, 232];
}

function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export function PlanetVisual({
  size = 200,
  color = "#6C5DE8",
  className = "",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const [br, bg, bb] = hexToRgb(color);
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.38;

    // Pre-compute gradient colors
    const highlight = `rgb(${Math.min(255, br + (255 - br) * 0.55)},${Math.min(255, bg + (255 - bg) * 0.55)},${Math.min(255, bb + (255 - bb) * 0.55)})`;
    const darkEdge = `rgb(${Math.round(br * 0.4)},${Math.round(bg * 0.4)},${Math.round(bb * 0.4)})`;
    const coreShadow = `rgb(${Math.round(br * 0.1)},${Math.round(bg * 0.1)},${Math.round(bb * 0.1)})`;

    // Stars background
    const stars = Array.from({ length: 60 }, () => ({
      x: Math.random() * size,
      y: Math.random() * size,
      rv: Math.random() * 1 + 0.3,
      a: Math.random() * 0.4 + 0.1,
    }));

    let frame = 0;
    let id: number;

    function draw() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Stars
      for (const s of stars) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.rv, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${s.a * (0.6 + 0.4 * Math.sin(frame * 0.02 + s.x))})`;
        ctx.fill();
      }

      // Outer glow (atmosphere)
      const outerGlow = ctx.createRadialGradient(
        cx,
        cy,
        r * 0.7,
        cx,
        cy,
        r * 1.8,
      );
      outerGlow.addColorStop(0, rgba(color, 0.15));
      outerGlow.addColorStop(0.5, rgba(color, 0.06));
      outerGlow.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = outerGlow;
      ctx.fillRect(0, 0, size, size);

      // Planet body — spherical gradient (design system style)
      const grad = ctx.createRadialGradient(
        cx - r * 0.3,
        cy - r * 0.35,
        0,
        cx,
        cy,
        r,
      );
      grad.addColorStop(0, highlight);
      grad.addColorStop(0.35, color);
      grad.addColorStop(0.7, darkEdge);
      grad.addColorStop(1, coreShadow);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Rim light (thin bright edge on top-left)
      const rim = ctx.createRadialGradient(
        cx - r * 0.35,
        cy - r * 0.35,
        0,
        cx - r * 0.35,
        cy - r * 0.35,
        r * 0.6,
      );
      rim.addColorStop(0, rgba(color, 0.25));
      rim.addColorStop(0.5, rgba(color, 0.08));
      rim.addColorStop(1, rgba(color, 0));
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = rim;
      ctx.fill();

      // Bottom shadow (dark side)
      const shadow = ctx.createRadialGradient(
        cx - r * 0.1,
        cy + r * 0.5,
        r * 0.1,
        cx,
        cy + r * 0.2,
        r * 1.3,
      );
      shadow.addColorStop(0, "rgba(0,0,0,0)");
      shadow.addColorStop(0.4, "rgba(0,0,0,0.2)");
      shadow.addColorStop(1, "rgba(0,0,0,0.6)");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = shadow;
      ctx.fill();

      frame++;
      id = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(id);
  }, [size, color]);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <div
        className="absolute rounded-full blur-xl"
        style={{
          width: size * 1.3,
          height: size * 1.3,
          background: rgba(color, 0.12),
        }}
      />
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="relative z-10"
      />
    </div>
  );
}
