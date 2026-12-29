import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        burgundy: {
          50: "#FBF3F5",
          100: "#F5E2E7",
          200: "#EAC2CC",
          300: "#DA95A7",
          400: "#C25E79",
          500: "#9E2E49",
          600: "#7F1F36",
          700: "#6D1A2B",
          800: "#541321",
          900: "#3D0D18",
          950: "#280810",
        },
        cream: {
          50: "#FFFEFC",
          100: "#FAF6F0",
          200: "#F2EAE0",
          300: "#E6D8C6",
          400: "#D6C2A7",
        },
        gold: {
          100: "#FBF5E4",
          200: "#F1E1B5",
          300: "#E2C67C",
          400: "#D4B05E",
          500: "#C6A15B",
          600: "#A8823B",
          700: "#85632B",
        },
        charcoal: {
          900: "#1E1B18",
          800: "#2F2A26",
          700: "#4A433D",
          600: "#6B6259",
          500: "#8C8277",
        },
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        luxe: "0 14px 40px -12px rgba(61, 13, 24, 0.14)",
        card: "0 6px 24px -8px rgba(30, 27, 24, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
