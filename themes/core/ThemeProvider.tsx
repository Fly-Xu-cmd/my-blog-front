"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useColorMode } from "./useColorMode";

type ThemeContextValue = ReturnType<typeof useColorMode>;
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme requires ThemeProvider");
  return value;
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const appearance = useColorMode();

  return (
    <ThemeContext.Provider value={appearance}>
      {children}
    </ThemeContext.Provider>
  );
}
