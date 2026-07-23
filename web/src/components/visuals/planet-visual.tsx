"use client";
import { useEffect, useRef } from "react";

interface Props {
  size?: number;
  className?: string;
}

export function PlanetVisual({ size = 200, className = "" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    let id: number;
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.35;

    function draw() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Outer glow
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.6);
      glow.addColorStop(0, "rgba(124, 58, 237, 0.15)");
      glow.addColorStop(0.5, "rgba(124, 58, 237, 0.05)");
      glow.addColorStop(1, "rgba(124, 58, 237, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);

      // Planet body with gradient
      const grad = ctx.createRadialGradient(
        cx - r * 0.3,
        cy - r * 0.3,
        0,
        cx,
        cy,
        r,
      );
      grad.addColorStop(0, "#6d28d9");
      grad.addColorStop(0.4, "#5b21b6");
      grad.addColorStop(0.7, "#4c1d95");
      grad.addColorStop(1, "#2e1065");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Surface glow highlight
      const highlight = ctx.createRadialGradient(
        cx - r * 0.25,
        cy - r * 0.3,
        0,
        cx - r * 0.25,
        cy - r * 0.3,
        r * 0.6,
      );
      highlight.addColorStop(0, "rgba(167, 139, 250, 0.5)");
      highlight.addColorStop(0.5, "rgba(167, 139, 250, 0.1)");
      highlight.addColorStop(1, "rgba(167, 139, 250, 0)");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = highlight;
      ctx.fill();

      // Light line (atmosphere edge)
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI * 0.6, Math.PI * 0.2);
      ctx.strokeStyle = "rgba(167, 139, 250, 0.3)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Bottom shadow
      const shadow = ctx.createRadialGradient(cx, cy + r * 0.3, 0, cx, cy, r);
      shadow.addColorStop(0, "rgba(0, 0, 0, 0)");
      shadow.addColorStop(1, "rgba(0, 0, 0, 0.6)");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = shadow;
      ctx.fill();

      frame++;
      id = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(id);
  }, [size]);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <div
        className="absolute rounded-full blur-3xl opacity-30"
        style={{
          width: size * 0.8,
          height: size * 0.8,
          backgroundColor: "rgba(124, 58, 237, 0.3)",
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
