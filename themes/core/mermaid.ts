import type { ColorMode } from "./types";

export function readDiagramTheme(root: HTMLElement, mode: ColorMode) {
  const styles = getComputedStyle(root);
  const color = (name: string) =>
    styles.getPropertyValue(`--color-${name}`).trim();
  const text = color("text");
  const panel = color("panel");
  return {
    darkMode: mode === "dark",
    fontFamily: styles.getPropertyValue("--font-sans").trim(),
    background: panel,
    primaryColor: color("diagram-node"),
    primaryBorderColor: color("diagram-border"),
    primaryTextColor: text,
    secondaryColor: panel,
    secondaryTextColor: text,
    tertiaryColor: color("background"),
    tertiaryTextColor: text,
    lineColor: color("diagram-edge"),
    textColor: text,
    edgeLabelBackground: panel,
  };
}
