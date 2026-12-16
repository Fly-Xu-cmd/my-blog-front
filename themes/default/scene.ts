// Scene-specific ranges; CSS handles color, opacity and static artwork.
export const glow = {
  sizeVh: [12, 32],
  peak: [0.35, 0.65],
  durationSec: [8, 13],
  delaySec: [0, 6],
  pauseSec: [1.5, 4.5],
  driftX: [-70, 70],
  driftY: [-40, 40],
  zones: [
    { left: [4, 16], top: [8, 24] },
    { left: [70, 86], top: [8, 24] },
    { left: [70, 86], top: [62, 80] },
    { left: [76, 88], top: [12, 22] },
    { left: [6, 16], top: [55, 75] },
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
