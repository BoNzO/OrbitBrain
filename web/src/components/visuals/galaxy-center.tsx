"use client";

interface Props {
  size?: number;
  className?: string;
}

export function GalaxyCenter({ size = 200, className = "" }: Props) {
  return (
    <div
      className={`relative flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Outer glow ring */}
      <div
        className="absolute rounded-full"
        style={{
          width: size,
          height: size,
          background:
            "radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)",
          animation: "breathe 3s ease-in-out infinite",
        }}
      />

      {/* Secondary ring */}
      <div
        className="absolute rounded-full"
        style={{
          width: size * 0.65,
          height: size * 0.65,
          background:
            "radial-gradient(circle, rgba(96,165,250,0.1) 0%, transparent 70%)",
          animation: "breathe 3.5s ease-in-out infinite",
          animationDelay: "0.5s",
        }}
      />

      {/* Inner glow */}
      <div
        className="absolute rounded-full"
        style={{
          width: size * 0.35,
          height: size * 0.35,
          background:
            "radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)",
        }}
      />

      {/* Core light */}
      <div
        className="absolute rounded-full"
        style={{
          width: size * 0.08,
          height: size * 0.08,
          backgroundColor: "#60a5fa",
          boxShadow:
            "0 0 30px rgba(96,165,250,0.8), 0 0 60px rgba(96,165,250,0.3), 0 0 100px rgba(96,165,250,0.1)",
        }}
      />
    </div>
  );
}
