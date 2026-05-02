// PickRV.com brand colors
// Base: Aurora dark theme (extended from Alaska RV Rent)
// Adds: per-category accents and per-state accents (loaded from DB at runtime)

const Colors = {
  // Brand surfaces (dark)
  midnight: "#0B1120",
  arcticNight: "#111B2E",
  glacier: "#1E3A5F",
  snow: "#F8FAFC",
  frost: "#94A3B8",
  ice: "#CBD5E1",

  // Brand accents (Aurora gradient)
  auroraGreen: "#00E89D",
  auroraPurple: "#8B5CF6",
  auroraBlue: "#38BDF8",
  auroraPink: "#F472B6",

  // Status / utility
  gold: "#FBBF24",
  danger: "#EF4444",
  success: "#10B981",
  warning: "#F59E0B",
  info: "#0EA5E9",

  // Glass surfaces
  glass: "rgba(255,255,255,0.05)",
  glassBorder: "rgba(255,255,255,0.10)",
  glassLight: "rgba(255,255,255,0.08)",

  // PickRV brand primary (used for the marketplace logo / CTA)
  brand: "#00E89D",
  brandDark: "#00B87E",
};

// Per-category accent colors (rentable verticals)
export const CategoryColors: Record<string, string> = {
  rv: "#00E89D",          // Aurora green
  motor: "#EF4444",       // Red — cars / pickups / SUVs
  boat: "#38BDF8",        // Blue — boats / yachts
  jet_ski: "#06B6D4",     // Cyan — jet skis
  snowmobile: "#A5F3FC",  // Ice cyan
  jeep: "#F97316",        // Orange — jeeps / off-road
  equipment: "#FBBF24",   // Amber — heavy equipment
  trailer: "#8B5CF6",     // Purple — trailers
};

// Default per-region tint (used when state.accentColor is missing)
export const RegionColors: Record<string, string> = {
  West: "#00E89D",
  South: "#FBBF24",
  Midwest: "#8B5CF6",
  Northeast: "#38BDF8",
  Pacific: "#06B6D4",
};

export default Colors;
