import type { ComponentType } from "react";

export type ColorMode = "light" | "dark";
export type ModePreference = ColorMode | "system";

export interface SceneProps {
  active: boolean;
  pathname: string;
}

export interface ThemePalette {
  background: string;
  surface: string;
  panel: string;
  header: string;
  control: string;
  text: string;
  muted: string;
  border: string;
  divider: string;
  primary: string;
  "on-primary": string;
  link: string;
  highlight: string;
  code: string;
  selection: string;
  "on-selection": string;
  scrollbar: string;
  "scrollbar-hover": string;
  "gradient-mid": string;
  "gradient-end": string;
  "action-bg": string;
  "action-hover": string;
}

export interface ThemeVariation {
  id: string;
  displayFont: string;
  modes: Record<
    ColorMode,
    {
      colors: ThemePalette;
      Background: ComponentType<SceneProps>;
    }
  >;
}
