import { createContext, ReactNode, useContext, useMemo, useState } from "react";
import { categoryAccent, CategorySlug } from "@/lib/marketplace";

interface CategoryTheme {
  category: CategorySlug | null;
  accent: string;
  setCategory: (cat: CategorySlug | null) => void;
}

const CategoryThemeContext = createContext<CategoryTheme | null>(null);

export function CategoryThemeProvider({ children }: { children: ReactNode }) {
  const [category, setCategory] = useState<CategorySlug | null>(null);
  const value = useMemo<CategoryTheme>(
    () => ({ category, accent: categoryAccent(category), setCategory }),
    [category],
  );
  return <CategoryThemeContext.Provider value={value}>{children}</CategoryThemeContext.Provider>;
}

export function useCategoryTheme(): CategoryTheme {
  const ctx = useContext(CategoryThemeContext);
  if (!ctx) {
    return { category: null, accent: categoryAccent(null), setCategory: () => {} };
  }
  return ctx;
}
