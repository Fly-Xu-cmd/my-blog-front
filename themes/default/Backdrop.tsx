import type { CSSProperties, ReactNode, Ref } from "react";

const sources = [
  [0.81, 0.16],
  [0.68, 0.39],
  [0.35, 0.73],
  [0.09, 0.32],
  [0.92, 0.54],
  [0.22, 0.88],
];

export function GlowStill() {
  return <div className="glow-still" />;
}

export function SkyStill() {
  return (
    <div className="night-sky absolute inset-0">
      <SkyPicture />
    </div>
  );
}

export function SkyPicture({
  root,
  scene,
  children,
  active = false,
  interactive = false,
}: {
  active?: boolean;
  root?: Ref<HTMLDivElement>;
  scene?: Ref<HTMLDivElement>;
  children?: ReactNode;
  interactive?: boolean;
}) {
  return (
    <div
      ref={root}
      className="responsive-sky absolute inset-0"
      data-renderer="image"
      data-field="idle"
      data-active={active ? "true" : "false"}
      data-interaction={interactive ? "entry" : "none"}
    >
      <div ref={scene} className="sky-scene">
        <div className="sky-picture">
          {sources.map(([x, y], i) => (
            <span
              key={i}
              className="sky-glimmer"
              style={
                {
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  "--star-index": i,
                } as CSSProperties
              }
            />
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}
