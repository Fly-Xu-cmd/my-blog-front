"use client";
import { createContext, useContext, type ReactNode } from "react";
import { App, ConfigProvider, theme as antd } from "antd";
import zhCN from "antd/locale/zh_CN";
import { useColorMode } from "./useColorMode";

type ThemeContextValue = Omit<ReturnType<typeof useColorMode>, "controls">;
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme requires ThemeProvider");
  return value;
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const { controls, ...appearance } = useColorMode();

  return (
    <ThemeContext.Provider value={appearance}>
      <ConfigProvider
        locale={zhCN}
        theme={{
          algorithm:
            appearance.mode === "dark"
              ? antd.darkAlgorithm
              : antd.defaultAlgorithm,
          components: controls?.components,
          token: { zIndexPopupBase: 11000, ...controls?.token },
        }}
      >
        <App component={false}>{children}</App>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
}
