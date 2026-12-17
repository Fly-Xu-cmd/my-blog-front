// One sample per CSS pixel. Keep the roofline, snow capacity and current
// depth separate so an exposed surface can slowly gather snow again.
export type Drift = {
  x: number;
  floor: Float32Array;
  capacity: Float32Array;
  depth: Float32Array;
};

function drift(x: number, width: number): Drift {
  return {
    x,
    floor: new Float32Array(width),
    capacity: new Float32Array(width),
    depth: new Float32Array(width),
  };
}

const wave = (x: number) =>
  Math.sin(x * 0.71) * 0.22 + Math.sin(x * 0.29) * 0.35;

// Rasterize the actual header font once per layout, not once per frame.
// Ignore lower strokes and spaces; a bounding box would suspend snow in midair.
function lettering(node: HTMLElement, bank: Drift, y: number, height: number) {
  const mask = document.createElement("canvas");
  mask.width = bank.floor.length;
  mask.height = Math.ceil(height);
  const ctx = mask.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const style = getComputedStyle(node);
  ctx.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
  const text = node.textContent || "";
  const metrics = ctx.measureText(text);
  const baseline =
    (height +
      metrics.actualBoundingBoxAscent -
      metrics.actualBoundingBoxDescent) /
    2;
  ctx.fillText(text, 0, baseline);
  const pixels = ctx.getImageData(0, 0, mask.width, mask.height).data;
  const brand = node.dataset.snow === "brand";
  const end =
    node.scrollWidth > node.clientWidth
      ? mask.width - parseFloat(style.fontSize)
      : mask.width;
  for (let i = 0; i < end; i++) {
    for (let row = 0; row < height * 0.42; row++) {
      if (pixels[(row * mask.width + i) * 4 + 3] < 68) continue;
      bank.floor[i] = y + row;
      break;
    }
  }
  // Bridge only tiny gaps between neighbouring strokes.
  for (let i = 1; i < end - 1; i++) {
    const a = bank.floor[i - 1],
      b = bank.floor[i + 1];
    if (
      a &&
      b &&
      Math.abs(a - b) < 2.5 &&
      (!bank.floor[i] || bank.floor[i] > Math.max(a, b))
    ) {
      bank.floor[i] = (a + b) / 2;
    }
  }
  for (let i = 0; i < end; i++) {
    if (!bank.floor[i] || (!bank.floor[i - 1] && !bank.floor[i + 1])) continue;
    const s = bank.x + i;
    const depth = (brand ? 1.72 : 1.2) + wave(s) + 1.03 * Math.sin(s * 0.195);
    if (depth > 0.73) bank.capacity[i] = depth;
  }
}

export function measureDrifts(header: HTMLElement) {
  const box = header.getBoundingClientRect();
  const sill = drift(0, header.clientWidth);
  for (let i = 0; i < sill.floor.length; i++) {
    sill.floor[i] = header.clientHeight;
    // Keep a continuous dusting beneath the taller, uneven drifts.
    const base = 1.55 + 0.24 * Math.sin(i * 0.093) + 0.12 * Math.cos(i * 0.169);
    const crest =
      1 +
      0.52 * Math.cos((i - 58) * 0.026) +
      0.3 * Math.sin(i * 0.043) +
      0.18 * Math.cos(i * 0.117);
    sill.capacity[i] = base + 1.05 * crest ** 2;
  }
  const banks = [sill];
  for (const node of header.querySelectorAll<HTMLElement | SVGSVGElement>(
    "[data-snow], [data-snow-tools] svg.lucide",
  )) {
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const width = Math.round(rect.width);
    const bank = drift(Math.round(rect.left - box.left), width);
    const y = rect.top - box.top;
    const avatar = node.dataset.snow === "avatar";
    if (!avatar && node instanceof HTMLElement) {
      lettering(node, bank, y, rect.height);
    } else {
      const search = node.classList.contains("lucide-search");
      const flat = node.classList.contains("lucide-menu");
      const rss = node.classList.contains("lucide-rss");
      const r = width * (avatar ? 0.5 : 0.36);
      for (let i = 0; i < width; i++) {
        const u = (i - width * (search ? 0.44 : rss ? 0.22 : 0.5)) / r;
        if (Math.abs(u) > 0.92 || (rss && u < 0)) continue;
        const arc = Math.sqrt(1 - u * u);
        bank.floor[i] =
          y +
          (avatar
            ? 1.2 + 0.65 * Math.sin(i * 0.81)
            : flat
              ? 5.5
              : 2.6) +
          (flat ? 0 : r * (1 - arc));
        bank.capacity[i] = Math.max(
          0,
          (avatar ? 5.8 : 1.45) * (1 - u * u) +
            wave(i) +
            (avatar ? 0.8 * Math.sin(i * 0.56) : 0),
        );
      }
    }
    banks.push(bank);
  }
  for (const bank of banks) {
    for (let i = 0; i < bank.depth.length; i++)
      bank.depth[i] = bank.capacity[i] * 0.87;
  }
  return banks;
}

export function paintDrifts(
  ctx: CanvasRenderingContext2D,
  banks: Drift[],
  { left, right }: { left: number; right: number },
  { top, base }: { top: string; base: string },
) {
  // Align the clip to device pixels. Include neighbouring samples for the
  // curved crest, but never paint over the untouched snow outside the clip.
  const scale = ctx.getTransform().a;
  const height = ctx.canvas.height / scale;
  const startX = Math.max(0, Math.floor((left - 2) * scale) / scale);
  const endX = Math.min(ctx.canvas.width, Math.ceil((right + 2) * scale)) / scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(startX, 0, endX - startX, height);
  ctx.clip();
  ctx.clearRect(startX, 0, endX - startX, height);
  const body = new Path2D(),
    lip = new Path2D();
  for (const { x, floor, depth } of banks) {
    const from = Math.max(0, Math.floor(startX) - x - 2);
    const to = Math.min(depth.length, Math.ceil(endX) - x + 2);
    for (let i = from; i < to; i++) {
      if (depth[i] < 0.35) continue;
      const start = i;
      while (
        i + 1 < to &&
        depth[i + 1] >= 0.35 &&
        Math.abs(floor[i + 1] - floor[i]) < 2.5
      )
        i++;
      if (start === i) continue;
      for (const path of [body, lip]) {
        path.moveTo(x + start - 0.3, floor[start]);
        for (let j = start; j < i; j++) {
          const crest = floor[j] - depth[j];
          path.quadraticCurveTo(
            x + j + 0.5,
            crest,
            x + j + 1,
            (crest + floor[j + 1] - depth[j + 1]) / 2,
          );
        }
        path.quadraticCurveTo(
          x + i + 1,
          floor[i] - depth[i],
          x + i + 1.3,
          floor[i],
        );
        for (let j = i; j >= start; j--) {
          const shadow = path === lip ? Math.max(0, depth[j] * 0.5 - 0.3) : 0;
          path.lineTo(x + j + 0.5, floor[j] - shadow);
        }
        path.closePath();
      }
    }
  }
  ctx.fillStyle = base;
  ctx.fill(body);
  ctx.fillStyle = top;
  ctx.fill(lip);
  ctx.restore();
}
