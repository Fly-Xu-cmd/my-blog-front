import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from "react";
import { clusterMember, clusters, foreground, hash } from "./stars";
import { meteor, sample } from "./scene";

export type Highlight = (pointer: PointerEvent | null) => void;

function visibleStars(plane: HTMLElement) {
  const { clientWidth: w, clientHeight: h } = plane;
  const { clientWidth: vw, clientHeight: vh } = document.documentElement;
  const compact = Math.min(vw, vh) <= 600;
  const stars = [];
  const [width, height] = w < h ? [900, 1600] : [1920, 1200];
  const visible = (u: number, v: number) =>
    Math.abs(u - 0.5) * w < vw / 2 && Math.abs(v - 0.5) * h < vh / 2;

  let flares = 0;
  for (const star of foreground) {
    if (stars.length >= (compact ? 16 : 42)) break;
    if (!visible(star.u, star.v)) continue;
    const edge = (Math.abs(star.u - 0.5) * w) / vw;
    const y = (star.v - 0.5) * h + vh / 2;
    const flare =
      edge > 0.24 &&
      edge < 0.48 &&
      y > 80 &&
      y < vh - 16 &&
      flares < (compact ? 6 : 16);
    if (flare) flares++;
    stars.push({ ...star, kind: flare ? "flare" : "pulse" });
  }

  for (const cluster of clusters) {
    for (let i = 0; i < (compact ? 1 : 3); i++) {
      const star = clusterMember(cluster, i, width, height);
      if (visible(star.u, star.v))
        stars.push({ ...star, id: cluster[2] * 100 + i, kind: "dust" });
    }
  }
  return stars;
}

export function Starlight({ ref }: { ref: Ref<Highlight> }) {
  const plane = useRef<HTMLDivElement>(null);
  const glint = useRef<HTMLSpanElement>(null);
  const [stars, setStars] = useState<ReturnType<typeof visibleStars>>([]);
  const [flareId, setFlareId] = useState<number | null>(null);

  useEffect(() => {
    const layer = plane.current!;
    let candidates: number[] = [];
    const observer = new ResizeObserver(() => {
      const visible = visibleStars(layer);
      candidates = visible
        .filter((star) => star.kind === "flare")
        .map((star) => star.id);
      setStars(visible);
      // A cropped-out flare cannot emit animationend; don't replay it on rotation.
      setFlareId((id) => (id !== null && candidates.includes(id) ? id : null));
    });
    // Cropping can change even if the covered image keeps the same size.
    observer.observe(layer);
    observer.observe(layer.parentElement!);
    // One clock for the whole sky, independent of star count and viewport changes.
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        if (candidates.length)
          setFlareId(candidates[Math.floor(Math.random() * candidates.length)]);
        schedule();
      }, sample(meteor.intervalMs));
    };
    schedule();
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  useImperativeHandle(
    ref,
    () => (pointer) => {
      const spot = glint.current!;
      if (!pointer) {
        spot.style.opacity = "0";
        return;
      }
      const box = plane.current!.getBoundingClientRect();
      let nearest;
      let distance = 72;
      for (const star of stars) {
        const dx = box.left + star.u * box.width - pointer.clientX;
        const dy = box.top + star.v * box.height - pointer.clientY;
        const d = Math.hypot(dx, dy);
        if (d < distance) {
          nearest = star;
          distance = d;
        }
      }
      if (nearest) {
        spot.style.left = `${nearest.u * 100}%`;
        spot.style.top = `${nearest.v * 100}%`;
      }
      spot.style.opacity = String(0.7 * (1 - distance / 72));
    },
    [stars],
  );

  return (
    <div className="sky-lights" ref={plane}>
      {stars
        .filter(({ id, kind }) => kind !== "flare" || id === flareId)
        .map(({ id, u, v, warm, kind }) => (
          <span
            key={id}
            className={`sky-light sky-${kind}`}
            onAnimationEnd={
              kind === "flare" ? () => setFlareId(null) : undefined
            }
            style={
              {
                left: `${u * 100}%`,
                top: `${v * 100}%`,
                color: warm ? "var(--sky-warm)" : "var(--sky-cool)",
                "--period": (kind === "dust" ? 6 : 3) + hash(id, 1, 978) * 4,
                "--phase": -hash(id, 2, 727) * 13,
              } as CSSProperties
            }
          />
        ))}
      <span ref={glint} className="sky-glint" />
    </div>
  );
}
