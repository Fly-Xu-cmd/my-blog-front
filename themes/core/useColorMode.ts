"use client";
import { useEffect, useRef, useState } from "react";
import {
  modeKey,
  modeQuery,
  parsePreference,
  resolveMode,
  savePreference,
} from "./preference";
import { interruptReveal, revealMode, type ThemeOrigin } from "./transition";
import type { ColorMode, ModePreference } from "./types";

interface Appearance {
  preference: ModePreference;
  mode: ColorMode;
  ready: boolean;
}

export function useColorMode() {
  const [appearance, setAppearance] = useState<Appearance>({
    preference: "system",
    mode: "light",
    ready: false,
  });
  const pending = useRef(0);

  function apply(preference: ModePreference) {
    const root = document.documentElement;
    const mode = resolveMode(preference);
    root.dataset.themePreference = preference;
    root.dataset.mode = mode;
    setAppearance({ preference, mode, ready: true });
  }

  useEffect(() => {
    const current = () =>
      parsePreference(document.documentElement.dataset.themePreference);
    const media = matchMedia(modeQuery);
    const followSystem = () => {
      if (current() === "system") apply("system");
    };
    const syncTab = (event: StorageEvent) => {
      if (event.key !== modeKey && event.key !== null) return;
      try {
        if (event.storageArea !== window.localStorage) return;
        // A newer choice can already exist when a background tab resumes.
        const saved = localStorage.getItem(modeKey);
        pending.current++;
        apply(parsePreference(saved));
      } catch {
        // Keep the current tab's preference if storage access was revoked.
      }
    };

    apply(current());
    media.addEventListener("change", followSystem);
    window.addEventListener("storage", syncTab);
    return () => {
      media.removeEventListener("change", followSystem);
      window.removeEventListener("storage", syncTab);
    };
  }, []);

  function setPreference(value: ModePreference, origin?: ThemeOrigin) {
    const request = ++pending.current;
    const root = document.documentElement;
    if (value === root.dataset.themePreference) return;
    const commit = () => {
      if (request !== pending.current) return;
      apply(value);
      savePreference(value);
    };
    if (resolveMode(value) === root.dataset.mode) commit();
    else revealMode(commit, origin);
  }

  function toggleMode(origin: ThemeOrigin) {
    // A second input can arrive before React has rendered the first choice.
    interruptReveal();
    const mode = document.documentElement.dataset.mode ?? appearance.mode;
    setPreference(mode === "dark" ? "light" : "dark", origin);
  }

  return { ...appearance, setPreference, toggleMode };
}
