// Cross-artifact design tokens for PickRV.
// Consumed by:
//   - web/tailwind.config.js (Vite + React)
//   - constants/colors.ts (Expo / React Native, via .d.ts types)
// Keep this file ESM-friendly and dependency-free so both build pipelines
// can import it without transformation.

export const AURORA_COLORS = {
  midnight: "#0B1120",
  arcticNight: "#111B2E",
  glacier: "#1E3A5F",
  snow: "#F8FAFC",
  frost: "#94A3B8",
  ice: "#CBD5E1",
  brand: "#00E89D",
  brandDark: "#00B87E",
  aurora: {
    green: "#00E89D",
    purple: "#8B5CF6",
    blue: "#38BDF8",
    pink: "#F472B6",
  },
  glass: "rgba(255,255,255,0.05)",
  glassBorder: "rgba(255,255,255,0.10)",
};

// Per-vehicle-category accent colors (kept in sync with constants/colors.ts on mobile).
export const CATEGORY_COLORS = {
  rv: "#00E89D",
  motor: "#EF4444",
  boat: "#38BDF8",
  jet_ski: "#22D3EE",
  snowmobile: "#A5F3FC",
  jeep: "#F97316",
  equipment: "#F59E0B",
  trailer: "#8B5CF6",
};

export const FONTS = {
  display: ["Outfit", "ui-sans-serif", "system-ui", "sans-serif"],
  sans: ["DM Sans", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
  mobile: ["Inter", "system-ui", "sans-serif"],
};

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 9999,
};

export const SHADOWS = {
  glow: "0 0 25px rgba(0, 232, 157, 0.25)",
};
