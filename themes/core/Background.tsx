"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { siteTheme } from "@/themes";
import { useTheme } from "./ThemeProvider";
import { motionQuery } from "./preference";

export default function Background() {
  const { mode } = useTheme();
  const pathname = usePathname();
  const [motion, setMotion] = useState(false);

  useEffect(() => {
    const media = matchMedia(motionQuery);
    const sync = () => setMotion(!media.matches && !document.hidden);
    sync();
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // CSS picks the initial scene even without hydration. Only the visible
  // scene may attach interaction handlers or schedule animation work.
  return (
    <div
      aria-hidden="true"
      className="site-background pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      data-motion={motion ? "active" : "paused"}
    >
      {(["light", "dark"] as const).map((key) => {
        const Scene = siteTheme.modes[key].Background;
        return (
          <div
            key={key}
            className="absolute inset-0"
            style={{ display: `var(--${key}-scene)` }}
          >
            <Scene active={motion && key === mode} pathname={pathname} />
          </div>
        );
      })}
    </div>
  );
}
