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
    const r = size * 0.38;

    // Stars background
    const stars = Array.from({ length: 80 }, () => ({
      x: Math.random() * size,
      y: Math.random() * size,
      r: Math.random() * 1.2 + 0.3,
      a: Math.random() * 0.5 + 0.1,
    }));

    function draw() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Stars
      for (const s of stars) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${s.a * (0.7 + 0.3 * Math.sin(frame * 0.02 + s.x))})`;
        ctx.fill();
      }

      // Outer glow (purple atmosphere)
      const outerGlow = ctx.createRadialGradient(
        cx,
        cy,
        r * 0.8,
        cx,
        cy,
        r * 1.6,
      );
      outerGlow.addColorStop(0, "rgba(124, 58, 237, 0.12)");
      outerGlow.addColorStop(0.5, "rgba(124, 58, 237, 0.06)");
      outerGlow.addColorStop(1, "rgba(124, 58, 237, 0)");
      ctx.fillStyle = outerGlow;
      ctx.fillRect(0, 0, size, size);

      // Planet body
      const grad = ctx.createRadialGradient(
        cx - r * 0.25,
        cy - r * 0.3,
        0,
        cx,
        cy,
        r,
      );
      grad.addColorStop(0, "#4f46e5");
      grad.addColorStop(0.3, "#7c3aed");
      grad.addColorStop(0.6, "#5b21b6");
      grad.addColorStop(0.85, "#3b0764");
      grad.addColorStop(1, "#1e0033");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Surface detail rings (atmosphere bands)
      for (let i = 0; i < 4; i++) {
        const yy = cy - r * 0.5 + i * r * 0.35;
        const rr = Math.sqrt(r * r - (yy - cy) * (yy - cy));
        if (!rr || rr < 0) continue;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          yy,
          rr * 0.9,
          2 + Math.sin(frame * 0.01 + i) * 0.5,
          0,
          0,
          Math.PI * 2,
        );
        ctx.strokeStyle = `rgba(167, 139, 250, ${0.05 + i * 0.03})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Atmosphere glow edge
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      const rim = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r);
      rim.addColorStop(0, "rgba(167, 139, 250, 0)");
      rim.addColorStop(0.6, "rgba(167, 139, 250, 0.05)");
      rim.addColorStop(0.85, "rgba(167, 139, 250, 0.15)");
      rim.addColorStop(1, "rgba(167, 139, 250, 0.3)");
      ctx.fillStyle = rim;
      ctx.fill();

      // Bottom shadow (dark side)
      const shadow = ctx.createRadialGradient(
        cx - r * 0.1,
        cy + r * 0.5,
        r * 0.1,
        cx,
        cy + r * 0.2,
        r * 1.2,
      );
      shadow.addColorStop(0, "rgba(0,0,0,0)");
      shadow.addColorStop(0.5, "rgba(0,0,0,0.3)");
      shadow.addColorStop(1, "rgba(0,0,0,0.7)");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = shadow;
      ctx.fill();

      // Light highlight (rim light from star)
      const light = ctx.createRadialGradient(
        cx - r * 0.35,
        cy - r * 0.35,
        0,
        cx - r * 0.35,
        cy - r * 0.35,
        r * 0.5,
      );
      light.addColorStop(0, "rgba(196, 181, 253, 0.2)");
      light.addColorStop(0.5, "rgba(196, 181, 253, 0.05)");
      light.addColorStop(1, "rgba(196, 181, 253, 0)");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = light;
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
        className="absolute rounded-full blur-xl opacity-30"
        style={{
          width: size * 1.2,
          height: size * 1.2,
          background:
            "radial-gradient(circle, rgba(124,58,237,0.2) 0%, transparent 70%)",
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
