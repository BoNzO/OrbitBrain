import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        void: {
          950: "#06060e",
          900: "#0a0a14",
          800: "#12121f",
          700: "#1a1a2e",
        },
        planet: {
          glow: "var(--planet-glow, #7c3aed)",
          primary: "var(--planet-primary, #5b21b6)",
          accent: "var(--planet-accent, #a78bfa)",
        },
        brand: {
          950: "#1a0520",
          900: "#2a0a30",
          800: "#3b0f45",
          700: "#5a1a6a",
          600: "#7c3aed",
          500: "#8b5cf6",
          400: "#a78bfa",
          300: "#c4b5fd",
          200: "#ddd6fe",
          100: "#ede9fe",
        },
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      letterSpacing: {
        logo: "var(--tracking-logo)",
        wide: "var(--tracking-wide)",
        wider: "var(--tracking-wider)",
        widest: "var(--tracking-widest)",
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
