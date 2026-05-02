/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#0B1120",
        arcticNight: "#111B2E",
        glacier: "#1E3A5F",
        snow: "#F8FAFC",
        frost: "#94A3B8",
        ice: "#CBD5E1",
        aurora: {
          green: "#00E89D",
          purple: "#8B5CF6",
          blue: "#38BDF8",
          pink: "#F472B6",
        },
        brand: "#00E89D",
        brandDark: "#00B87E",
        glass: "rgba(255,255,255,0.05)",
        glassBorder: "rgba(255,255,255,0.10)",
      },
      fontFamily: {
        display: ["Outfit", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: [
          "DM Sans",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      boxShadow: {
        glow: "0 0 25px rgba(0, 232, 157, 0.25)",
      },
    },
  },
  plugins: [],
};
