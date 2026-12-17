// The offline image and the lazy light layer use the same star coordinates.
export function hash(x: number, y: number, seed: number) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

// Keep the reading column sparse without drawing a hard boundary in the sky.
export const foreground = Array.from({ length: 240 }, (_, id) => ({
  id,
  u: hash(id, 11, 7817),
  v: hash(id, 23, 32879),
  warm: id % 11 === 0,
})).filter(({ id, u }) => hash(id, 43, 7021) < 0.45 + Math.abs(u - 0.5) * 1.6);

export const clusters = [
  [0.132, 0.805, 110, 34],
  [0.271, 0.86, 44, 22],
  [0.713, 0.562, 58, 18],
  [0.819, 0.308, 82, 31],
  [0.927, 0.236, 42, 28],
] as const;

export function clusterMember(
  [x, y, count, spread]: (typeof clusters)[number],
  i: number,
  width: number,
  height: number,
) {
  const theta = hash(i, count, 923) * Math.PI * 2;
  const distance = spread * Math.sqrt(-Math.log(1 - hash(i, count, 5153)));
  return {
    u: x + (Math.cos(theta) * distance) / width,
    v: y + (Math.sin(theta) * distance) / height,
    warm: i % 7 === 0,
  };
}
