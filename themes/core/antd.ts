import type { ThemeConfig } from "antd";

// Ant needs resolved colors and numeric pixel lengths for its palette and scale.
export function readControlTheme(root: HTMLElement): ThemeConfig {
  const styles = getComputedStyle(root);
  const value = (name: string) => styles.getPropertyValue("--" + name).trim();
  const color = (name: string) => value("color-" + name);
  const px = (name: string) => {
    const length = value(name);
    const scale = length.endsWith("rem") ? parseFloat(styles.fontSize) : 1;
    return parseFloat(length) * scale;
  };

  return {
    components: {
      Button: { primaryColor: color("on-primary") },
      Input: { activeBorderColor: color("focus") },
      Select: { activeBorderColor: color("focus") },
    },
    token: {
      fontFamily: value("font-sans"),
      fontFamilyCode: value("font-mono"),
      fontSize: px("control-size"),
      fontWeightStrong: Number(value("weight-heading")),
      borderRadius: px("radius-control"),
      borderRadiusSM: px("radius-sm"),
      borderRadiusLG: px("radius-lg"),
      boxShadow: value("shadow-popup"),
      boxShadowSecondary: value("shadow-popup"),
      colorPrimary: color("primary"),
      colorPrimaryHover: color("primary-hover"),
      colorPrimaryActive: color("primary-active"),
      colorLink: color("link"),
      colorLinkHover: color("primary-hover"),
      colorText: color("text"),
      colorTextHeading: color("heading"),
      colorTextSecondary: color("muted"),
      colorTextPlaceholder: color("placeholder"),
      colorTextDisabled: color("disabled"),
      colorBorder: color("border"),
      colorSplit: color("divider"),
      colorBgContainer: color("control"),
      colorBgElevated: color("panel"),
      colorBgMask: color("overlay"),
      colorBgTextHover: color("hover"),
      colorBgTextActive: color("active"),
      controlItemBgHover: color("hover"),
      controlItemBgActive: color("active"),
      controlOutline: color("focus-ring"),
      colorSuccess: color("success"),
      colorWarning: color("warning"),
      colorError: color("error"),
      colorInfo: color("info"),
      motionDurationFast: value("duration-fast"),
      motionDurationMid: value("duration-normal"),
      motionDurationSlow: value("duration-slow"),
    },
  };
}
