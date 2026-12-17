"use client";

import { useId } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/themes/core/ThemeProvider";
import { Button } from "./controls/button";
import { usePullCord } from "./usePullCord";

export default function ThemeToggle() {
  const { mode, ready, toggleMode } = useTheme();
  const cord = usePullCord((button, resumePress) => {
    const rect = button.getBoundingClientRect();
    toggleMode({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      resumePress,
    });
  });
  const id = useId();
  const label = !ready
    ? "切换主题"
    : mode === "dark"
      ? "切换到浅色模式"
      : "切换到深色模式";

  return (
    <Button
      size="icon"
      className="theme-toggle"
      aria-label={label}
      title={label}
      {...cord.handlers}
    >
      <span className="theme-toggle-symbol" aria-hidden="true">
        <Sun className="size-5 theme-icon-light dark:hidden" />
        <Moon className="size-5 theme-icon-dark hidden dark:block" />
        <span className="theme-cord" ref={cord.thread}>
          <svg viewBox="-8 0 16 42" preserveAspectRatio="none" fill="none">
            <defs>
              <linearGradient
                id={id}
                gradientUnits="userSpaceOnUse"
                x1="0"
                x2="0"
                y1="2"
                y2="42"
              >
                <stop stopColor="currentColor" stopOpacity="0" />
                <stop offset=".22" stopColor="currentColor" stopOpacity=".65" />
                <stop offset=".62" stopColor="currentColor" stopOpacity=".34" />
                <stop offset="1" stopColor="var(--cord-tint)" />
              </linearGradient>
            </defs>
            <g stroke={`url(#${id})`}>
              <path
                ref={cord.line}
                id={id + "-line"}
                d="M0 36 Q0 22 0 2"
                pathLength="1"
              />
            </g>
            <use
              key={cord.pulse}
              href={`#${id}-line`}
              className="theme-spark"
              data-lit={cord.pulse > 0}
            />
          </svg>
          <span ref={cord.bead} className="theme-bead" />
        </span>
      </span>
    </Button>
  );
}
