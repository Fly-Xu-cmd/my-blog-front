import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motionQuery } from "@/themes/core/preference";

type Press = { id: number; x: number; y: number; still: boolean };

export function usePullCord(
  toggle: (
    button: HTMLButtonElement,
    resumePress: (event: PointerEvent, hit: Element) => void,
  ) => void,
) {
  const thread = useRef<HTMLSpanElement>(null);
  const line = useRef<SVGPathElement>(null);
  const bead = useRef<HTMLSpanElement>(null);
  const [pulse, setPulse] = useState(0);
  const press = useRef<Press | null>(null);
  const ignoreClick = useRef(false);
  const swing = useRef({ x: 0, y: 0, vx: 0, vy: 0, frame: 0, length: 42 });

  function draw() {
    const { x, y, vx, length } = swing.current;
    // The thread lags the pearl on the way back. Its upper end stays fixed.
    const bend = x * 0.32 - vx * 0.016;
    line.current?.setAttribute(
      "d",
      `M${x * 0.89} ${36 + (y * 42) / length} Q${bend} 22 0 2`,
    );
    if (bead.current) bead.current.style.translate = `${x}px ${y}px`;
  }

  function release(kick: number) {
    const s = swing.current;
    cancelAnimationFrame(s.frame);
    s.vx = kick;
    s.vy = 0;
    let last = performance.now();
    function tick(now: number) {
      const dt = Math.min(0.025, Math.max(0, (now - last) / 1000));
      last = now;
      // Gravity restores the sideways swing more slowly than the stretch.
      s.vx -= (210 * s.x + 11 * s.vx) * dt;
      s.vy -= (460 * s.y + 24 * s.vy) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (Math.hypot(s.x, s.y, s.vx / 14, s.vy / 21) < 0.1) {
        s.x = s.y = s.vx = s.vy = 0;
      } else {
        s.frame = requestAnimationFrame(tick);
      }
      draw();
    }
    s.frame = requestAnimationFrame(tick);
  }

  useEffect(() => {
    const s = swing.current;
    const media = matchMedia(motionQuery);
    const reset = () => {
      cancelAnimationFrame(s.frame);
      s.x = s.y = s.vx = s.vy = 0;
      press.current = null;
      setPulse(0);
      draw();
    };
    media.addEventListener("change", reset);
    return () => {
      cancelAnimationFrame(s.frame);
      media.removeEventListener("change", reset);
    };
  }, []);

  function begin(button: HTMLButtonElement, e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    ignoreClick.current = false;
    const still = matchMedia(motionQuery).matches;
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, still };
    button.setPointerCapture(e.pointerId);
    if (still) return;
    const s = swing.current;
    cancelAnimationFrame(s.frame);
    s.length = thread.current!.offsetHeight;
    s.vx = 0;
    s.y = 4;
    draw();
  }

  function onPointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const start = press.current;
    if (start?.id !== e.pointerId || start.still) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const s = swing.current;
    s.x = 24 * Math.tanh(dx / 24);
    s.y = 4 + 14 * Math.tanh(dy / 14) - s.x ** 2 / (2 * s.length);
    draw();
  }

  function finish(e: ReactPointerEvent<HTMLButtonElement>) {
    const start = press.current;
    if (start?.id !== e.pointerId) return;
    press.current = null;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    // Touch drags may never produce a click. Handle them here and consume
    // the matching click on devices that do send one. Taps stay native.
    const dragged = Math.hypot(dx, dy) > 7;
    ignoreClick.current = e.type !== "pointerup" || dragged;
    if (e.type === "pointerup" && dragged && dy >= Math.abs(dx)) {
      activate(e.currentTarget);
    } else if (!start.still) {
      release(0);
    }
  }

  function activate(button: HTMLButtonElement) {
    if (!matchMedia(motionQuery).matches) {
      const s = swing.current;
      s.length = thread.current!.offsetHeight;
      s.y = Math.max(7, s.y);
      draw();
      release(Math.abs(s.x) > 2 ? 0 : -76);
      setPulse((value) => value + 1);
    }
    toggle(button, (event, hit) => {
      if (button.contains(hit)) begin(button, event);
    });
  }

  return {
    thread,
    line,
    bead,
    pulse,
    handlers: {
      onClick(event: MouseEvent<HTMLButtonElement>) {
        if (!event.detail || !ignoreClick.current)
          activate(event.currentTarget);
      },
      onPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
        begin(event.currentTarget, event.nativeEvent);
      },
      onPointerMove,
      onPointerUp: finish,
      onPointerCancel: finish,
      onLostPointerCapture: finish,
    },
  };
}
