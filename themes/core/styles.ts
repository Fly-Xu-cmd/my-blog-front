import type { ColorMode, ThemeVariation } from "./types";

// Render directly in the document head. Only accepts bundled, trusted theme
// definitions; the same palette supplies Ant Design after hydration.
export function themeStyles(theme: ThemeVariation) {
  const rules = (mode: ColorMode) => {
    const colors = Object.entries(theme.modes[mode].colors)
      .map(([key, value]) => `--color-${key}:${value};`)
      .join("");
    return `color-scheme:${mode};--light-scene:${mode === "light" ? "block" : "none"};--dark-scene:${mode === "dark" ? "block" : "none"};${colors}`;
  };
  const dark = rules("dark");
  return `:root{--font-display:${theme.displayFont};${rules("light")}}
    :root.dark{${dark}}
    @media (prefers-color-scheme: dark){:root:not([data-theme-preference]){${dark}}}`;
}
