// Type declarations for shared/design-tokens.js so TypeScript code
// (mobile and web) can import the tokens with full IntelliSense.

export interface AuroraColors {
  midnight: string;
  arcticNight: string;
  glacier: string;
  snow: string;
  frost: string;
  ice: string;
  brand: string;
  brandDark: string;
  aurora: {
    green: string;
    purple: string;
    blue: string;
    pink: string;
  };
  glass: string;
  glassBorder: string;
}

export interface CategoryColors {
  rv: string;
  motor: string;
  boat: string;
  jet_ski: string;
  snowmobile: string;
  jeep: string;
  equipment: string;
  trailer: string;
}

export const AURORA_COLORS: AuroraColors;
export const CATEGORY_COLORS: CategoryColors;
export const FONTS: {
  display: string[];
  sans: string[];
  mobile: string[];
};
export const RADII: {
  sm: number;
  md: number;
  lg: number;
  xl: number;
  pill: number;
};
export const SHADOWS: {
  glow: string;
};
