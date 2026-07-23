"use client";

interface Props {
  className?: string;
}

const ORBITS = [
  { r: 38, color: "rgba(124,58,237,0.15)" },
  { r: 65, color: "rgba(124,58,237,0.1)" },
  { r: 92, color: "rgba(124,58,237,0.06)" },
];

const PLANETS = [
  {
    orbit: 38,
    angle: 0,
    size: 8,
    color: "#a78bfa",
    glow: "rgba(167,139,250,0.4)",
    speed: 25,
  },
  {
    orbit: 65,
    angle: 2.1,
    size: 7,
    color: "#f97316",
    glow: "rgba(249,115,22,0.3)",
    speed: 35,
  },
  {
    orbit: 92,
    angle: 4.3,
    size: 6,
    color: "#60a5fa",
    glow: "rgba(96,165,250,0.3)",
    speed: 50,
  },
];

export function SolarSystemVisual({ className = "" }: Props) {
  const size = 200;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <div
      className={`relative ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Outer glow */}
      <div
        className="absolute rounded-full"
        style={{
          left: cx - size * 0.4,
          top: cy - size * 0.4,
          width: size * 0.8,
          height: size * 0.8,
          background:
            "radial-gradient(circle, rgba(124,58,237,0.1) 0%, transparent 70%)",
        }}
      />

      {/* Center star with pulsing glow */}
      <div
        className="absolute rounded-full animate-breathe"
        style={{
          left: cx - 6,
          top: cy - 6,
          width: 12,
          height: 12,
          backgroundColor: "#8b5cf6",
          boxShadow:
            "0 0 30px rgba(139,92,246,0.6), 0 0 60px rgba(139,92,246,0.2)",
          zIndex: 10,
        }}
      />

      {/* Orbital rings */}
      {ORBITS.map((o, i) => (
        <div
          key={i}
          className="absolute rounded-full border"
          style={{
            left: cx - o.r,
            top: cy - o.r,
            width: o.r * 2,
            height: o.r * 2,
            borderColor: o.color,
            borderWidth: 0.5,
          }}
        />
      ))}

      {/* Planets */}
      {PLANETS.map((p, i) => (
        <div
          key={i}
          className="absolute"
          style={
            {
              left: cx - p.size / 2,
              top: cy - p.size / 2 - p.orbit,
              width: p.size,
              height: p.size,
              animation: `orbit ${p.speed}s linear infinite`,
              "--orbit-r": `${p.orbit}px`,
              transformOrigin: `${p.size / 2}px ${p.orbit + p.size / 2}px`,
            } as React.CSSProperties
          }
        >
          {/* Planet glow */}
          <div
            className="absolute rounded-full blur-md"
            style={{
              left: -p.size,
              top: -p.size,
              width: p.size * 3,
              height: p.size * 3,
              backgroundColor: p.glow,
            }}
          />
          {/* Planet body */}
          <div
            className="relative rounded-full"
            style={{
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              boxShadow: `0 0 8px ${p.glow}`,
            }}
          />
        </div>
      ))}
    </div>
  );
}
