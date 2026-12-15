import type { ColorMode, ModePreference } from "./types";

export const modeKey = "theme"; // Keep preferences saved by earlier releases.
export const modeQuery = "(prefers-color-scheme: dark)";
export const motionQuery = "(prefers-reduced-motion: reduce)";

export function parsePreference(
  value: string | null | undefined,
): ModePreference {
  return value === "light" || value === "dark" ? value : "system";
}

export function resolveMode(preference: ModePreference): ColorMode {
  if (preference !== "system") return preference;
  return window.matchMedia(modeQuery).matches ? "dark" : "light";
}

export function savePreference(value: ModePreference) {
  try {
    if (value === "system") localStorage.removeItem(modeKey);
    else localStorage.setItem(modeKey, value);
  } catch {
    // The current page still works when persistence is unavailable.
  }
}

// Runs before the body is painted. React takes over this DOM snapshot rather
// than applying its server fallback to the document during hydration.
export const bootstrapScript = `(() => {
  let p;
  try { p = localStorage.getItem("${modeKey}"); } catch {}
  if (p !== "light" && p !== "dark") p = "system";
  const root = document.documentElement;
  root.dataset.themePreference = p;
  root.classList.toggle("dark", p === "dark" || (p === "system" && matchMedia("${modeQuery}").matches));
})();`;
