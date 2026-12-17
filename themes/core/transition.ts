import { flushSync } from "react-dom";
import { motionQuery } from "./preference";

export interface ThemeOrigin {
  x: number;
  y: number;
  resumePress?: (event: PointerEvent, hit: Element) => void;
}

// Chromium can target the snapshot root on mouse down and the live control
// on mouse up, sending the click to their common ancestor instead.
function restorePress(event: PointerEvent, origin?: ThemeOrigin) {
  const hit = document.elementFromPoint(event.clientX, event.clientY);
  if (!hit) return;
  origin?.resumePress?.(event, hit);
  // Touch taps already retarget the live control. Keep the cord's own capture.
  if (event.pointerType !== "mouse") return;
  const control = hit.closest("a[href], button:enabled");
  const id = event.pointerId;
  if (!(control instanceof HTMLElement) || control.hasPointerCapture(id)) return;
  control.setPointerCapture(id);
  const cancelOutside = (move: PointerEvent) => {
    if (move.pointerId !== id) return;
    if (!control.contains(document.elementFromPoint(move.clientX, move.clientY)))
      control.releasePointerCapture(id);
  };
  control.addEventListener("pointermove", cancelOutside);
  control.addEventListener(
    "lostpointercapture",
    () => control.removeEventListener("pointermove", cancelOutside),
    { once: true },
  );
}

// Only gate the expensive page snapshot, never the user's choice.
const burstInterval = 500;
let lastRequest = -Infinity;
let interrupt: (() => void) | undefined;

export function interruptReveal() {
  interrupt?.();
}

export function revealMode(commit: () => void, origin?: ThemeOrigin) {
  interruptReveal();
  if (
    !document.startViewTransition ||
    document.hidden ||
    matchMedia(motionQuery).matches
  ) {
    commit();
    return;
  }

  const now = performance.now();
  const burst = now - lastRequest < burstInterval;
  lastRequest = now;
  if (burst) {
    commit();
    return;
  }

  const root = document.documentElement;
  const position = origin ? `${origin.x}px ${origin.y}px` : "100% 0";
  root.style.setProperty("--reveal-origin", position);
  root.dataset.themeReveal = "";
  let committed = false;
  const apply = () => {
    if (committed) return;
    committed = true;
    flushSync(commit);
  };
  const clearStyles = () => {
    delete root.dataset.themeReveal;
    root.style.removeProperty("--reveal-origin");
  };
  try {
    const transition = document.startViewTransition(apply);
    const cleanup = () => {
      document.removeEventListener("pointerdown", onPress, true);
      if (interrupt !== stop) return;
      interrupt = undefined;
      clearStyles();
    };
    const stop = () => {
      transition.skipTransition();
      cleanup();
      // skipTransition can run before the browser calls the update callback.
      apply();
    };
    const onPress = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      stop();
      if (event.target === root) restorePress(event, origin);
    };
    interrupt = stop;
    document.addEventListener("pointerdown", onPress, true);
    // Skipping before the first frame rejects ready with AbortError.
    void transition.ready.catch(() => {});
    transition.finished.then(cleanup, cleanup);
  } catch {
    clearStyles();
    apply();
  }
}
