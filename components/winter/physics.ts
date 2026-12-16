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
      ? Math.min(12, Math.max(8, Math.round(width / 42)))
      : Math.min(28, Math.max(18, Math.round(width / 54)));
    this.limit = mobile ? 35 : 80;
    for (let i = 0; i < this.count; i++) this.flakes.push(this.flake(true));
  }

  private flake(initial = false): Particle {
    return {
      x: random(0, this.width),
      y: initial ? random(0, this.height) : -2,
      vx: 0,
      vy: 0,
      size: random(1.7, 3.5),
      phase: random(0, Math.PI * 2),
      loose: false,
    };
  }

  // A passing pointer only bends the flight path. Approach a bounded
  // velocity instead of adding impulses on every pointer event.
  gust(x: number, y: number, dx: number, dy: number, seconds: number) {
    const distance = Math.hypot(dx, dy);
    if (!distance) return;
    const speed = Math.min(1, distance / seconds / 900);
    const strength = (1 - Math.exp(-distance / 24)) * speed;
    for (const p of this.flakes) {
      if (p.loose) continue;
      const t = Math.min(
        1,
        Math.max(0, ((x - p.x) * dx + (y - p.y) * dy) / (distance * distance)),
      );
      const gap = Math.hypot(x - dx * t - p.x, y - dy * t - p.y);
      if (gap >= 28) continue;
      const influence = (1 - gap / 28) * strength;
      p.vx += ((10 * dx) / distance - p.vx) * influence;
      p.vy += (this.fallSpeed(p) + (3 * dy) / distance - p.vy) * influence;
    }
  }

  private fallSpeed(p: Particle) {
    return 3 + p.size * 2.55;
  }

  disturb(x: number, y: number, release: boolean) {
    const radius = release ? 31 : 22;
    for (const p of this.flakes) {
      const dx = p.x - x,
        dy = p.y - y;
      const f = 1 - (dx * dx + dy * dy) / (radius * radius);
      if (f <= 0) continue;
      p.vx = clamp(p.vx + dx * (release ? 1.3 : 0.35) * f, 65);
      p.vy = clamp(p.vy + (release ? dy - 5 : 2) * f, 65);
    }
    if (!release) return;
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
        const amount = depth * f * 0.9;
        bank.depth[i] -= amount;
        this.dirty = true;
        removed += amount;
        if (removed < 3.2 || this.flakes.length >= this.limit) continue;
        this.flakes.push({
          x: x + dx,
          y: y + dy,
          vx: dx * 1.6 + random(-18, 18),
          vy: random(-49, -19),
          size: random(1.5, 2.8),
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
        p.vy += (this.fallSpeed(p) - p.vy) * 3.2 * dt;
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
