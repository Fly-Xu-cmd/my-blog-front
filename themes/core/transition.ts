import { flushSync } from "react-dom";
import { motionQuery } from "./preference";

export interface ThemeOrigin {
  x: number;
  y: number;
}

let latestTransition = 0;

export function revealMode(commit: () => void, origin?: ThemeOrigin) {
  if (
    !document.startViewTransition ||
    document.hidden ||
    matchMedia(motionQuery).matches
  ) {
    commit();
    return;
  }

  const root = document.documentElement;
  const id = ++latestTransition;
  const position = origin ? `${origin.x}px ${origin.y}px` : "100% 0";
  root.style.setProperty("--reveal-origin", position);
  root.dataset.themeReveal = "";
  const cleanup = () => {
    if (id !== latestTransition) return;
    delete root.dataset.themeReveal;
    root.style.removeProperty("--reveal-origin");
  };
  try {
    const transition = document.startViewTransition(() => flushSync(commit));
    transition.finished.then(cleanup, cleanup);
  } catch {
    cleanup();
    commit();
  }
}
