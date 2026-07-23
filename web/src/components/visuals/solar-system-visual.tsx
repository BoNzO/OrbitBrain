"use client";

interface Props {
  className?: string;
}

const ORBITS = [
  { r: 40, color: "#7c3aed" },
  { r: 70, color: "#5b21b6" },
  { r: 100, color: "#4c1d95" },
];

const PLANETS = [
  { orbitIndex: 0, angle: 0, size: 8, color: "#a78bfa", speed: 0.005 },
  { orbitIndex: 1, angle: 2.1, size: 6, color: "#f97316", speed: 0.008 },
  { orbitIndex: 2, angle: 4.3, size: 5, color: "#60a5fa", speed: 0.012 },
];

export function SolarSystemVisual({ className = "" }: Props) {
  const size = 220;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <div
      className={`relative ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Center star */}
      <div
        className="absolute rounded-full"
        style={{
          left: cx - 5,
          top: cy - 5,
          width: 10,
          height: 10,
          backgroundColor: "#8b5cf6",
          boxShadow: "0 0 20px rgba(139, 92, 246, 0.6)",
          zIndex: 10,
        }}
      />

      {/* Animated planets with CSS */}
      {PLANETS.map((p, i) => {
        const orbit = ORBITS[p.orbitIndex];
        return (
          <div
            key={i}
            className="absolute"
            style={
              {
                left: cx - p.size / 2,
                top: cy - p.size / 2 - orbit.r,
                width: p.size,
                height: p.size,
                animation: `orbit ${20 + i * 10}s linear infinite`,
                "--orbit-r": `${orbit.r}px`,
                transformOrigin: `${p.size / 2}px ${orbit.r + p.size / 2}px`,
                zIndex: 5,
              } as React.CSSProperties
            }
          >
            <div
              className="rounded-full"
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                boxShadow: `0 0 10px ${p.color}66`,
              }}
            />
          </div>
        );
      })}

      {/* Orbit rings */}
      {ORBITS.map((o, i) => (
        <div
          key={i}
          className="absolute rounded-full border"
          style={{
            left: cx - o.r,
            top: cy - o.r,
            width: o.r * 2,
            height: o.r * 2,
            borderColor: `${o.color}22`,
            borderWidth: 1,
          }}
        />
      ))}
    </div>
  );
}
