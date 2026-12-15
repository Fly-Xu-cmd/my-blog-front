import type { ThemeVariation } from "../core/types";
import { GlowStill, SkyStill } from "./Backdrop";

export const defaultTheme: ThemeVariation = {
  modes: {
    light: {
      Still: GlowStill,
      load: () => import("./GlowBackground"),
    },
    dark: {
      Still: SkyStill,
      load: () => import("./StarryBackground"),
    },
  },
};
