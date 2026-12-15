"use client";
import { useRef } from "react";
import { Moon, Sun, Monitor } from "lucide-react";
import { Button, Dropdown } from "antd";
import { useTheme } from "@/themes/core/ThemeProvider";
import type { ModePreference } from "@/themes/core/types";

const options: { key: ModePreference; label: string; icon: React.ReactNode }[] =
  [
    { key: "light", label: "浅色", icon: <Sun size={16} /> },
    { key: "dark", label: "深色", icon: <Moon size={16} /> },
    { key: "system", label: "跟随系统", icon: <Monitor size={16} /> },
  ];

/**
 * 主题切换按钮组件
 * 点击时获取按钮在视口中的中心坐标，传递给 View Transition 动画作为扩散原点
 */
export default function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  const btnRef = useRef<HTMLButtonElement>(null);

  const items = options.map((o) => ({
    key: o.key,
    label: (
      <div className="flex items-center gap-2">
        {o.icon}
        <span>{o.label}</span>
        {o.key === preference && (
          <span className="ml-auto text-(--color-primary)">✓</span>
        )}
      </div>
    ),
  }));

  /**
   * 获取按钮中心在视口中的坐标，作为动画扩散原点
   */
  const getOrigin = () => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return undefined;
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  return (
    <Dropdown
      menu={{
        items,
        selectable: true,
        selectedKeys: [preference],
        onClick: ({ key }) => setPreference(key as ModePreference, getOrigin()),
      }}
      trigger={["click"]}
      placement="bottom"
      getPopupContainer={() => document.body}
      overlayStyle={{ marginTop: 8 }}
    >
      <Button
        type="text"
        shape="circle"
        icon={
          <span className="theme-toggle-symbol" aria-hidden="true">
            <Sun size={16} className="theme-icon-light" />
            <Moon size={16} className="theme-icon-dark" />
            <Monitor size={16} className="theme-icon-system" />
          </span>
        }
        ref={btnRef}
        aria-label="切换主题"
        className="theme-toggle flex h-9 w-9 items-center justify-center rounded-full transition-colors"
      />
    </Dropdown>
  );
}
