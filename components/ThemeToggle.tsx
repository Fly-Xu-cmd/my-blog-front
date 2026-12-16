"use client";
import { useRef } from "react";
import { Check, Moon, Sun, Monitor } from "lucide-react";
import { Button } from "./controls/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { useTheme } from "@/themes/core/ThemeProvider";
import type { ModePreference } from "@/themes/core/types";

const options: { key: ModePreference; label: string; icon: React.ReactNode }[] =
  [
    { key: "light", label: "浅色", icon: <Sun className="size-4" /> },
    { key: "dark", label: "深色", icon: <Moon className="size-4" /> },
    { key: "system", label: "跟随系统", icon: <Monitor className="size-4" /> },
  ];

/**
 * 主题切换按钮组件
 * 点击时获取按钮在视口中的中心坐标，传递给 View Transition 动画作为扩散原点
 */
export default function ThemeToggle({
  winter,
}: {
  winter: { enabled: boolean; setEnabled: (enabled: boolean) => void } | null;
}) {
  const { preference, setPreference } = useTheme();
  const btnRef = useRef<HTMLButtonElement>(null);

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
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        render={
          <Button
            size="icon"
            ref={btnRef}
            aria-label="切换主题"
            className="theme-toggle"
          />
        }
      >
        <span className="theme-toggle-symbol" aria-hidden="true">
          <Sun className="size-5 theme-icon-light" />
          <Moon className="size-5 theme-icon-dark" />
          <Monitor className="size-5 theme-icon-system" />
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent data-ui-overlay="" align="center" sideOffset={8}>
        {options.map(({ key, icon, label }) => (
          <DropdownMenuItem
            key={key}
            aria-current={preference === key ? "true" : undefined}
            onClick={() => setPreference(key, getOrigin())}
          >
            {icon}
            {label}
            {preference === key && (
              <Check
                aria-hidden="true"
                className="ml-auto size-4 text-(--color-primary)"
              />
            )}
          </DropdownMenuItem>
        ))}
        {winter && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={winter.enabled}
              onCheckedChange={winter.setEnabled}
              className="cursor-pointer py-2"
            >
              导航积雪
            </DropdownMenuCheckboxItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
