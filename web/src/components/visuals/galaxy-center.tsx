"use client";

interface Props {
  size?: number;
  className?: string;
}

export function GalaxyCenter({ size = 200, className = "" }: Props) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Outer glow ring */}
      <div
        className="absolute rounded-full animate-pulse-glow"
        style={
          {
            width: size,
            height: size,
            background:
              "radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)",
            "--planet-glow": "#7c3aed",
          } as React.CSSProperties
        }
      />

      {/* Inner glow */}
      <div
        className="absolute rounded-full"
        style={{
          width: size * 0.5,
          height: size * 0.5,
          background:
            "radial-gradient(circle, rgba(59,130,246,0.15) 0%, transparent 70%)",
          animation: "breathe 3s ease-in-out infinite",
        }}
      />

      {/* Core */}
      <div
        className="absolute rounded-full"
        style={{
          width: size * 0.08,
          height: size * 0.08,
          backgroundColor: "#60a5fa",
          boxShadow:
            "0 0 30px rgba(96, 165, 250, 0.8), 0 0 60px rgba(96, 165, 250, 0.3)",
        }}
      />
    </div>
  );
}
