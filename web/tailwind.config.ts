import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        void: {
          950: "#01000a",
          900: "#05020f",
          800: "#0a0520",
          700: "#100a30",
        },
        planet: {
          glow: "var(--planet-glow, #5a8aff)",
          primary: "var(--planet-primary, #1a3a8e)",
          accent: "var(--planet-accent, #a0c0ff)",
        },
      },
      fontFamily: {
        display: ["var(--font-cinzel)", "serif"],
        body: ["var(--font-dm-sans)", "sans-serif"],
      },
      animation: {
        orbit: "orbit 20s linear infinite",
        breathe: "breathe 4s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
        "nebula-pulse": "nebulaPulse 3s ease-in-out infinite",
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
      },
    },
  },
  plugins: [],
};
export default config;
