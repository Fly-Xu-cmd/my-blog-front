"use client";
import { lazy, Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { siteTheme } from "@/themes";
import { useTheme } from "./ThemeProvider";
import { motionQuery } from "./preference";
import type { SceneDefinition } from "./types";

function lazyScene({ load, Still }: SceneDefinition) {
  // A failed decorative chunk should leave the static artwork in place.
  return lazy(() => load().catch(() => ({ default: Still })));
}

const scenes = {
  light: lazyScene(siteTheme.modes.light),
  dark: lazyScene(siteTheme.modes.dark),
};

export default function Background() {
  const { mode, ready } = useTheme();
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

  // CSS can select the still before hydration. Wait for the actual mode to
  // avoid starting the light chunk on an initial dark page.
  const animate = ready && motion;
  return (
    <div
      aria-hidden="true"
      className="site-background pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      data-motion={animate ? "active" : "paused"}
    >
      {(["light", "dark"] as const).map((key) => {
        const { Still } = siteTheme.modes[key];
        const Scene = scenes[key];
        return (
          <div key={key} className="absolute inset-0" data-scene={key}>
            {animate && key === mode ? (
              <Suspense fallback={<Still pathname={pathname} />}>
                <Scene pathname={pathname} />
              </Suspense>
            ) : (
              <Still pathname={pathname} />
            )}
          </div>
        );
      })}
    </div>
  );
}
