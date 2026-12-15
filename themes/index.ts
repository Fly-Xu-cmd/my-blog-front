"use client";
import { siteThemeId } from "./selection";
import { defaultTheme } from "./default/theme";

export const siteTheme = { default: defaultTheme }[siteThemeId];
