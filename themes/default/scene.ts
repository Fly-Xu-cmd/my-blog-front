// Scene-specific ranges; CSS handles color, opacity and static artwork.
export const glow = {
  sizeVh: [26, 38],
  peak: [0.32, 0.5],
  durationSec: [8, 13],
  delaySec: [0, 6],
  pauseSec: [1.5, 4.5],
  driftX: [-36, 36],
  driftY: [-12, 12],
  zones: [
    { left: [9, 18], top: [6, 12] },
    { left: [52, 64], top: [3, 9] },
  ],
} as const;

export const meteor = {
  cooldownMs: 8000,
  intervalMs: [20000, 40000],
  durationMs: 1000,
  delayMs: 180,
} as const;

export function sample([min, max]: readonly [number, number]) {
  return min + Math.random() * (max - min);
}
