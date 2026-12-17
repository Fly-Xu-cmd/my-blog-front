// A composed stellar landscape. Generation runs offline, never in the browser.
// Run: node scripts/generate-night-sky.mjs
import { mkdir, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  clusterMember,
  clusters,
  foreground,
  hash,
} from "../themes/default/stars.ts";
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
const clamp = (n) => Math.max(0, Math.min(1, n));
function noise(x, y, seed) {
  const ix = Math.floor(x),
    iy = Math.floor(y);
  const fx = x - ix,
    fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, seed),
    b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed),
    d = hash(ix + 1, iy + 1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}
function fbm(x, y, seed, octaves = 5) {
  let value = 0,
    scale = 0.5,
    total = 0;
  for (let i = 0; i < octaves; i++) {
    value += noise(x, y, seed + i * 1031) * scale;
    total += scale;
    scale *= 0.5;
    x *= 2.02;
    y *= 2.02;
  }
  return value / total;
}
const bell = (distance, spread) => Math.exp(-((distance / spread) ** 2));

// Work along and across a projected arc. The core is low on the left;
// the opposite arm climbs out of the frame, clear of the reading column.
function field(u, v, portrait) {
  const x = portrait ? (u + 0.055) / 1.045 : (u - 0.015) / 0.965;
  const y = portrait ? (v + 0.04) / 0.83 : (v + 0.32) / 1.19;
  const s = Math.atan2(x, y);
  const r = Math.hypot(x, y) - 1;
  const core = bell(s - 0.18, 0.17);
  const arm = bell(s - 1.03, 0.24);
  const bend = fbm(s * 6, r * 10, 4127) - 0.5;
  const d = r + bend * 0.09;
  const pockets = fbm(s * 11, d * 17, 9257);
  const spread = 0.046 + core * 0.024 + arm * 0.01 + (pockets - 0.5) * 0.06;
  const broad = bell(d, spread * 2.8);
  const spine = bell(d, spread);
  const knots = fbm(s * 29 + bend, d * 43, 7831, 6);

  // Irregular absorbing filaments split the star clouds rather than tracing
  // one smooth line through the middle of the band.
  const dust = fbm(s * 18 + knots * 0.6, d * 29 + bend, 7251, 6);
  const lane = d + 0.009 + (dust - 0.5) * 0.092;
  const fork = lane + 0.045 * Math.sin(s * 9 + knots * 2);
  const opacity =
    bell(lane, 0.005 + 0.011 * dust) * clamp(3.8 * (dust - 0.28)) +
    bell(fork, 0.007) * clamp(4 * (knots - 0.37));
  const extinction = Math.exp(
    -opacity * (0.12 + 1.36 * clamp((knots - 0.32) * 3)),
  );
  const glow = 0.7 + core * 0.47 + arm * 0.32;
  const light =
    glow *
    extinction *
    (broad * (6 + pockets * 13) +
      spine * (9 + 31 * pockets ** 2 + 48 * knots ** 3));
  return { light, warm: core * bell(d, 0.085), broad, spine, extinction };
}

async function render(width, height, filename) {
  const pixels = new Float32Array(width * height * 3);
  const portrait = height > width;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const { light, warm } = field(x / width, y / height, portrait);
      const grain = (hash(x, y, 19023) - 0.5) * light * 0.36;
      const index = (y * width + x) * 3;
      pixels[index] = 14 + light * (0.84 + warm * 0.29) + grain;
      pixels[index + 1] = 16 + light * (0.94 + warm * 0.06) + grain;
      pixels[index + 2] = 19 + light * (1.1 - warm * 0.24) + grain;
    }
  }
  function star(u, v, radius, light, tint = [0.8, 0.88, 1]) {
    const px = u * width,
      py = v * height;
    const reach = Math.ceil(radius * 3);
    for (let y = Math.floor(py) - reach; y <= Math.ceil(py) + reach; y++)
      for (let x = Math.floor(px) - reach; x <= Math.ceil(px) + reach; x++) {
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const d = ((x - px) ** 2 + (y - py) ** 2) / (radius * radius);
        const value = Math.exp(-d * 2) * light;
        const index = (y * width + x) * 3;
        for (let c = 0; c < 3; c++) pixels[index + c] += value * tint[c];
      }
  }
  // Many unresolved stars in the Milky Way, a restrained number across dark sky.
  for (let i = 0; i < 67000; i++) {
    const u = hash(i, 17, 19471),
      v = hash(i, 31, 31591);
    const f = field(u, v, portrait);
    const chance = (0.012 + f.spine * 0.68 + f.broad * 0.12) * f.extinction;
    if (hash(i, 71, 12587) > chance) continue;
    star(u, v, 0.5 + hash(i, 57, 15791) * 0.3, 18 + hash(i, 89, 48187) * 42);
  }
  // Small, loose associations at different apparent distances. Concentrate
  // faint members near the centre and let a few spill out into the dark sky.
  for (const cluster of clusters) {
    const count = cluster[2];
    for (let i = 0; i < count; i++) {
      const { u, v, warm } = clusterMember(cluster, i, width, height);
      const light = hash(i, count, 2147) ** 4;
      star(
        u,
        v,
        0.6 + light * 0.55,
        36 + light * 96,
        warm ? [1, 0.84, 0.67] : [0.78, 0.88, 1],
      );
    }
  }
  for (const { id: i, u, v, warm } of foreground) {
    const f = field(u, v, portrait);
    const light =
      (75 + hash(i, 17, 23981) ** 2 * 175) * (0.65 + f.extinction * 0.35);
    const radius = 0.95 + hash(i, 29, 9773) ** 2 * 0.5;
    star(u, v, radius, light, warm ? [1, 0.87, 0.7] : [0.8, 0.88, 1]);
    if (light > 160) star(u, v, radius * 2.8, light * 0.085);
    if (light > 211) star(u, v, radius * 5, light * 0.07);
  }
  // These sources also anchor the few CSS glimmers on the same image plane.
  for (const [u, v] of [
    [0.81, 0.16],
    [0.68, 0.39],
    [0.35, 0.73],
    [0.09, 0.32],
    [0.92, 0.54],
    [0.22, 0.88],
  ]) {
    star(u, v, 1.25, 205, [0.9, 0.94, 1]);
    star(u, v, 3.5, 34, [0.72, 0.84, 1]);
    star(u, v, 9, 13, [0.64, 0.76, 1]);
  }
  const output = new URL("../public/backgrounds/" + filename, import.meta.url);
  await mkdir(new URL(".", output), { recursive: true });
  const bytes = Buffer.from(
    pixels.map((value) => Math.round(Math.max(0, Math.min(255, value)))),
  );
  await sharp(bytes, { raw: { width, height, channels: 3 } })
    .webp({ quality: 88, effort: 6 })
    .toFile(fileURLToPath(output));
  console.log(
    `${filename}: ${width}x${height}, ${(await stat(output)).size} bytes`,
  );
}

await render(1920, 1200, "milky-way.webp");
await render(900, 1600, "milky-way-portrait.webp");
