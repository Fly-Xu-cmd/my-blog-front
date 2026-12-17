import type { ComponentType } from "react";

export type ColorMode = "light" | "dark";
export type ModePreference = ColorMode | "system";

export interface SceneProps {
  pathname: string;
}

export interface SceneDefinition {
  Still: ComponentType<SceneProps>;
  load: () => Promise<{ default: ComponentType<SceneProps> }>;
}

export interface ThemeVariation {
  modes: Record<ColorMode, SceneDefinition>;
}
