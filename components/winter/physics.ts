import type { Drift } from "./drifts";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  loose: boolean;
};
const random = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (x: number, limit: number) =>
  Math.max(-limit, Math.min(limit, x));

export class SnowField {
  flakes: Particle[] = [];
  dirty = true;
  private recovery = 0;
  private elapsed = 0;
  readonly count: number;
  readonly limit: number;
  constructor(
    public width: number,
    public height: number,
    public banks: Drift[],
    mobile: boolean,
  ) {
    this.count = mobile
      ? Math.min(15, Math.max(8, Math.round(width / 34)))
      : Math.min(35, Math.max(20, Math.round(width / 44)));
    this.limit = mobile ? 35 : 80;
    for (let i = 0; i < this.count; i++) this.flakes.push(this.flake(true));
  }

  private flake(initial = false): Particle {
    return {
      x: random(0, this.width),
      y: initial ? random(0, this.height) : -2,
      vx: 0,
      vy: 0,
      size: random(0.74, 2.55),
      phase: random(0, Math.PI * 2),
      loose: false,
    };
  }

  // Sample a swept gust rather than relying on pointer event frequency.
  gust(x: number, y: number, dx: number, dy: number, seconds: number) {
    const distance = Math.hypot(dx, dy);
    const speed = Math.min(1, distance / seconds / 1100);
    if (speed < 0.025) return;
    const steps = Math.min(12, Math.ceil(distance / 18));
    for (let i = 0; i < steps; i++) {
      this.disturb(
        x - (dx * i) / steps,
        y - (dy * i) / steps,
        36,
        clamp((dx / steps) * 3.5, 66),
        clamp((dy / steps) * 2, 36),
        speed * Math.min(0.18, (distance / steps) * 0.015),
      );
    }
  }

  disturb(
    x: number,
    y: number,
    radius: number,
    wx: number,
    wy: number,
    erosion: number,
  ) {
    for (const p of this.flakes) {
      const dx = p.x - x,
        dy = p.y - y;
      const f = 1 - (dx * dx + dy * dy) / (radius * radius);
      if (f <= 0) continue;
      const radial = erosion === 0 || erosion > 0.5;
      p.vx = clamp(p.vx + (wx + (radial ? dx * 3 : 0)) * f, 140);
      p.vy = clamp(p.vy + (wy + (radial ? dy * 1.6 : 0)) * f, 110);
    }
    if (!erosion) return;
    for (const bank of this.banks) {
      const left = Math.max(0, Math.floor(x - radius - bank.x));
      const right = Math.min(bank.depth.length, Math.ceil(x + radius - bank.x));
      let removed = 0;
      for (let i = left; i < right; i++) {
        const depth = bank.depth[i];
        if (depth < 0.35) continue;
        const dx = bank.x + i - x,
          dy = bank.floor[i] - depth - y;
        const f = 1 - (dx * dx + dy * dy) / (radius * radius);
        if (f <= 0) continue;
        const amount = depth * Math.min(1, f * erosion);
        bank.depth[i] -= amount;
        this.dirty = true;
        removed += amount;
        if (removed < 1.8 || this.flakes.length >= this.limit) continue;
        this.flakes.push({
          x: x + dx,
          y: y + dy,
          vx: wx + dx * 2 + random(-24, 24),
          vy: random(-49, -19),
          size: random(1, 2.5),
          phase: 0,
          loose: true,
        });
        removed = 0;
      }
    }
  }

  step(dt: number) {
    this.elapsed += dt;
    this.recovery += dt;
    if (this.recovery >= 1) {
      for (const { depth, capacity } of this.banks) {
        for (let i = 0; i < depth.length; i++) {
          if (depth[i] >= capacity[i]) continue;
          depth[i] = Math.min(capacity[i], depth[i] + capacity[i] / 55);
          this.dirty = true;
        }
      }
      this.recovery = 0;
    }
    const breeze = 2 + Math.sin(this.elapsed * 0.42) * 4;
    for (let n = this.flakes.length - 1; n >= 0; n--) {
      const p = this.flakes[n];
      const oldY = p.y;
      if (p.loose) {
        p.vy += 205 * dt;
        p.vx *= 1 - 1.45 * dt;
      } else {
        p.vx +=
          (breeze + Math.sin(this.elapsed * 1.2 + p.phase) * 4 - p.vx) *
          2.6 *
          dt;
        p.vy += (4 + p.size * 3.8 - p.vy) * 3.2 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      let landed = false;
      for (const bank of this.banks) {
        const i = Math.floor(p.x) - bank.x;
        if (!bank.capacity[i]) continue;
        const surface = bank.floor[i] - bank.depth[i];
        if (oldY > surface || p.y < surface) continue;
        if (bank.depth[i] < bank.capacity[i]) {
          bank.depth[i] = Math.min(
            bank.capacity[i],
            bank.depth[i] + p.size * 0.35,
          );
          this.dirty = true;
        }
        landed = true;
        break;
      }
      if (landed || p.y > this.height + 2 || p.x < 0 || p.x > this.width) {
        if (p.loose) this.flakes.splice(n, 1);
        else this.flakes[n] = this.flake();
      }
    }
  }
}
