import type { ThemeConfig } from "antd";

// Ant's palette algorithm requires concrete colors, not var() expressions.
// Read once after the mode attribute changes, never on a component render.
export function readControlTheme(root: HTMLElement): ThemeConfig {
  const styles = getComputedStyle(root);
  const color = (name: string) =>
    styles.getPropertyValue(`--color-${name}`).trim();
  return {
    components: { Button: { primaryColor: color("on-primary") } },
    token: {
      colorPrimary: color("primary"),
      colorLink: color("link"),
      colorText: color("text"),
      colorTextSecondary: color("muted"),
      colorBorder: color("border"),
      colorBgContainer: color("control"),
      colorBgElevated: color("panel"),
    },
  };
}
