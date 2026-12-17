import { motionQuery } from "@/themes/core/preference";
import { measureDrifts, paintDrifts } from "./drifts";
import { SnowField } from "./physics";

function sprite(style: CSSStyleDeclaration) {
  const image = document.createElement("canvas");
  image.width = image.height = 24;
  const ctx = image.getContext("2d")!;
  // Tint a soft alpha mask without interpolating toward transparent black.
  const color = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
  color.addColorStop(0, "#fff");
  color.addColorStop(0.35, "#ffffffed");
  color.addColorStop(0.72, "#ffffff48");
  color.addColorStop(1, "#ffffff00");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 24, 24);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = style.getPropertyValue("--snow-flake");
  ctx.fillRect(0, 0, 24, 24);
  return image;
}

export function startSnow(header: HTMLElement) {
  const settled = document.createElement("canvas");
  const airborne = document.createElement("canvas");
  const ground = settled.getContext("2d"),
    air = airborne.getContext("2d");
  if (!ground || !air) return;
  for (const layer of [settled, airborne]) {
    layer.className = "header-snow";
    layer.setAttribute("aria-hidden", "true");
  }
  header.append(settled, airborne);
  header.dataset.winter = "";
  const motion = matchMedia(motionQuery);
  const coarse = matchMedia("(pointer: coarse)");
  const style = getComputedStyle(header);
  const events = new AbortController();
  const { signal } = events;
  let field: SnowField;
  let mobile = false,
    frame = 0,
    last = 0,
    next = 0,
    activeUntil = 0;
  let slowFrames = 0,
    economy = false;
  const snowColors = () => ({
    top: style.getPropertyValue("--snow-top"),
    base: style.getPropertyValue("--snow-base"),
  });
  let colors = snowColors();
  let flake = sprite(style);
  let left = 0,
    top = 0;

  function draw() {
    if (field.dirty) {
      paintDrifts(ground!, field.banks, field.dirty, colors);
      field.dirty = undefined;
    }
    air!.clearRect(0, 0, field.width, field.height);
    if (motion.matches) return;
    for (let i = 0; i < field.flakes.length; i++) {
      const p = field.flakes[i];
      if (economy && !p.loose && i % 2 === 0) continue;
      const d = p.size * (p.loose ? 2.1 : 2.5);
      air!.globalAlpha = p.loose ? 0.82 : 0.38 + p.size * 0.14;
      air!.drawImage(flake, p.x - d / 2, p.y - d / 2, d, d);
    }
  }

  function tick(now: number) {
    if (motion.matches || document.hidden) return;
    frame = requestAnimationFrame(tick);
    const idleFps = economy ? 18 : mobile ? 24 : 30;
    const fps = now < activeUntil ? (mobile || economy ? 30 : 60) : idleFps;
    const period = 1000 / fps;
    if (now < next - 0.8) return;
    const elapsed = now - last;
    next = Math.max((next || now) + period, now + period / 2);
    last = now;
    const start = performance.now();
    field.step(Math.min(0.065, elapsed / 1000));
    draw();
    if (!economy) {
      const overBudget =
        performance.now() - start > (mobile ? 3 : 2) || elapsed > period * 1.85;
      slowFrames = overBudget ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames >= 10) economy = true;
    }
  }

  function resume() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    draw();
    if (!motion.matches) {
      last = next = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function layout() {
    if (signal.aborted) return;
    const box = header.getBoundingClientRect();
    left = box.left;
    top = box.top;
    mobile = coarse.matches || box.width < 768;
    const scale = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
    const width = header.clientWidth,
      height = header.clientHeight;
    for (const ctx of [ground!, air!]) {
      ctx.canvas.width = Math.round(width * scale);
      ctx.canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }
    field = new SnowField(width, height, measureDrifts(header), mobile);
    resume();
  }
  layout();
  const resize = new ResizeObserver(() => {
    if (
      field.width !== header.clientWidth ||
      field.height !== header.clientHeight
    )
      layout();
  });
  resize.observe(header);
  if (document.fonts.status === "loading")
    void document.fonts.ready.then(layout);
  coarse.addEventListener("change", layout, { signal });
  motion.addEventListener("change", resume, { signal });
  document.addEventListener("visibilitychange", resume, { signal });
  const theme = new MutationObserver(() => {
    colors = snowColors();
    flake = sprite(style);
    field.invalidate();
    if (!document.hidden) draw();
  });
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-mode", "data-theme-preference"],
  });

  type Point = { x: number; y: number; time: number };
  let previous: Point | undefined;
  let press: Point | undefined;
  const point = (e: MouseEvent) => ({
    x: e.clientX - left,
    y: e.clientY - top,
    time: performance.now(),
  });
  const passive = { signal, passive: true, capture: true };
  const reset = () => {
    previous = press = undefined;
  };
  header.addEventListener(
    "pointermove",
    (e) => {
      if (!e.isPrimary || motion.matches) return;
      const p = point(e);
      if (previous && p.time - previous.time < 100) {
        const dx = p.x - previous.x,
          dy = p.y - previous.y;
        if (
          e.pointerType !== "touch" ||
          (press && Math.abs(p.x - press.x) > Math.abs(p.y - press.y) + 6)
        ) {
          field.gust(
            p.x,
            p.y,
            dx,
            dy,
            Math.max(0.008, (p.time - previous.time) / 1000),
          );
          activeUntil = p.time + 550;
        }
      }
      previous = p;
    },
    passive,
  );
  header.addEventListener(
    "pointerdown",
    (e) => {
      if (motion.matches || !e.isPrimary || e.button !== 0) return;
      press = previous = point(e);
      if (e.pointerType !== "touch") field.disturb(press.x, press.y, false);
      next = 0;
      activeUntil = press.time + 700;
    },
    passive,
  );
  header.addEventListener(
    "click",
    (e) => {
      if (motion.matches) return;
      const p = point(e);
      if (e.detail === 0 && e.target instanceof Element) {
        const box = e.target.getBoundingClientRect();
        p.x = box.left - left + box.width / 2;
        p.y = box.top - top + box.height / 2;
      } else if (
        !press ||
        p.time - press.time > 600 ||
        Math.hypot(p.x - press.x, p.y - press.y) > 9
      )
        return;
      field.disturb(p.x, p.y, true);
      // The first RAF timestamp can precede the event. Bypass the idle cap
      // for the release frame, including taps and keyboard activation.
      next = 0;
      activeUntil = p.time + 900;
      reset();
    },
    passive,
  );
  header.addEventListener("pointercancel", reset, passive);
  header.addEventListener(
    "pointerleave",
    (e) => {
      if (e.pointerType === "mouse") reset();
    },
    { signal, passive: true },
  );
  window.addEventListener("scroll", reset, { signal, passive: true });
  return () => {
    events.abort();
    cancelAnimationFrame(frame);
    resize.disconnect();
    theme.disconnect();
    settled.remove();
    airborne.remove();
    delete header.dataset.winter;
  };
}
