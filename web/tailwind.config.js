import {
  AURORA_COLORS,
  CATEGORY_COLORS,
  FONTS,
  SHADOWS,
} from "../shared/design-tokens.js";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: AURORA_COLORS.midnight,
        arcticNight: AURORA_COLORS.arcticNight,
        glacier: AURORA_COLORS.glacier,
        snow: AURORA_COLORS.snow,
        frost: AURORA_COLORS.frost,
        ice: AURORA_COLORS.ice,
        aurora: AURORA_COLORS.aurora,
        brand: AURORA_COLORS.brand,
        brandDark: AURORA_COLORS.brandDark,
        glass: AURORA_COLORS.glass,
        glassBorder: AURORA_COLORS.glassBorder,
        // Per-vehicle-category accents shared with mobile
        category: CATEGORY_COLORS,
      },
      fontFamily: {
        display: FONTS.display,
        sans: FONTS.sans,
      },
      boxShadow: {
        glow: SHADOWS.glow,
      },
    },
  },
  plugins: [],
};
