"use client";
import { createContext, useContext, type ReactNode } from "react";
import { App, ConfigProvider, theme as antd } from "antd";
import zhCN from "antd/locale/zh_CN";
import { siteTheme } from "@/themes";
import { useColorMode } from "./useColorMode";

const ThemeContext = createContext<ReturnType<typeof useColorMode> | null>(
  null,
);

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme requires ThemeProvider");
  return value;
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const appearance = useColorMode();
  const { mode } = appearance;
  const { colors } = siteTheme.modes[mode];

  return (
    <ThemeContext.Provider value={appearance}>
      <ConfigProvider
        locale={zhCN}
        theme={{
          algorithm:
            mode === "dark" ? antd.darkAlgorithm : antd.defaultAlgorithm,
          components: { Button: { primaryColor: colors["on-primary"] } },
          token: {
            zIndexPopupBase: 11000,
            colorPrimary: colors.primary,
            colorLink: colors.link,
            colorText: colors.text,
            colorTextSecondary: colors.muted,
            colorBorder: colors.border,
            colorBgContainer: colors.control,
            colorBgElevated: colors.panel,
          },
        }}
      >
        <App component={false}>{children}</App>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
}
