import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#08080D",
        card: "#15151F",
        elevated: "#1B1B27",
        line: "#26263A",
        "line-soft": "rgba(255,255,255,0.08)",
        "ink-hi": "#F5F5F8",
        "ink-mid": "#A6A6B8",
        "ink-low": "#6C6C7E",
        violet: "#6C5DE8",
        "violet-mid": "#8B7CF6",
        "violet-deep": "#4A3FC4",
        "planet-teal": "#4ECDC4",
        "planet-orange": "#E8734A",
        "planet-blue": "#5B8DEF",
        "planet-green": "#4CC790",
        "planet-gold": "#E8B94A",
        "planet-pink": "#C767D9",
        green: "#2FD9A8",
        red: "#E85B5B",
        "planet-glow": "var(--planet-glow, #6C5DE8)",
        "planet-primary": "var(--planet-primary, #4A3FC4)",
        "planet-accent": "var(--planet-accent, #8B7CF6)",
      },
      borderRadius: {
        "28": "28px",
        "20": "20px",
        "14": "14px",
        "9": "9px",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      animation: {
        orbit: "orbit 20s linear infinite",
        breathe: "breathe 4s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
        "nebula-pulse": "nebulaPulse 3s ease-in-out infinite",
        "spin-slow": "spin 60s linear infinite",
        "fade-in": "fadeIn 0.5s ease-out forwards",
      },
      keyframes: {
        orbit: {
          "0%": {
            transform: "rotate(0deg) translateX(var(--orbit-r)) rotate(0deg)",
          },
          "100%": {
            transform:
              "rotate(360deg) translateX(var(--orbit-r)) rotate(-360deg)",
          },
        },
        breathe: {
          "0%,100%": { transform: "scale(1)", opacity: "0.9" },
          "50%": { transform: "scale(1.04)", opacity: "1" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        pulseGlow: {
          "0%,100%": { boxShadow: "0 0 20px var(--planet-glow)44" },
          "50%": { boxShadow: "0 0 50px var(--planet-glow)88" },
        },
        nebulaPulse: {
          "0%,100%": { opacity: "0.4", transform: "scale(1)" },
          "50%": { opacity: "0.8", transform: "scale(1.08)" },
        },
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
