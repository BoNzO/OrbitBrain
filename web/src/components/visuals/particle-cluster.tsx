"use client";
import { useEffect, useRef } from "react";

interface Props {
  className?: string;
  particleCount?: number;
}

export function ParticleCluster({
  className = "",
  particleCount = 100,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 280;
    canvas.width = size;
    canvas.height = size;
    const cx = size / 2;
    const cy = size / 2;

    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * size,
      y: Math.random() * size,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      r: Math.random() * 3 + 0.5,
      alpha: Math.random() * 0.4 + 0.15,
      hue: Math.random() > 0.5 ? 260 : 210,
      orbitAngle: Math.random() * Math.PI * 2,
      orbitSpeed: (Math.random() - 0.5) * 0.002,
      orbitR: Math.random() * size * 0.4 + size * 0.05,
    }));

    let id: number;
    function draw() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, size, size);

      // Center glow
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.45);
      glow.addColorStop(0, "rgba(139, 92, 246, 0.2)");
      glow.addColorStop(0.4, "rgba(124, 58, 237, 0.08)");
      glow.addColorStop(1, "rgba(124, 58, 237, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);

      // Inner core glow
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.12);
      core.addColorStop(0, "rgba(139, 92, 246, 0.15)");
      core.addColorStop(1, "rgba(139, 92, 246, 0)");
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, size, size);

      // Blue secondary glow
      const blueGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.3);
      blueGlow.addColorStop(0, "rgba(96, 165, 250, 0.08)");
      blueGlow.addColorStop(1, "rgba(96, 165, 250, 0)");
      ctx.fillStyle = blueGlow;
      ctx.fillRect(0, 0, size, size);

      // Update and draw particles
      for (const p of particles) {
        p.orbitAngle += p.orbitSpeed;
        p.x = cx + Math.cos(p.orbitAngle) * p.orbitR;
        p.y = cy + Math.sin(p.orbitAngle) * p.orbitR;
        p.x += p.vx;
        p.y += p.vy;

        // Wrap around
        if (p.x < -10) p.x = size + 10;
        if (p.x > size + 10) p.x = -10;
        if (p.y < -10) p.y = size + 10;
        if (p.y > size + 10) p.y = -10;
      }

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 50) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(124, 58, 237, ${0.06 * (1 - dist / 50)})`;
            ctx.lineWidth = 0.4;
            ctx.stroke();
          }
        }
      }

      // Draw particles
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 50%, 60%, ${p.alpha})`;
        ctx.fill();

        // Small glow around brighter particles
        if (p.r > 2) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${p.hue}, 50%, 60%, ${p.alpha * 0.08})`;
          ctx.fill();
        }
      }

      id = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(id);
  }, [particleCount]);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <div
        className="absolute rounded-full blur-3xl opacity-20"
        style={{
          width: 200,
          height: 200,
          background:
            "radial-gradient(circle, rgba(139,92,246,0.3) 0%, transparent 70%)",
        }}
      />
      <canvas
        ref={canvasRef}
        width={280}
        height={280}
        className="relative z-10"
      />
    </div>
  );
}
