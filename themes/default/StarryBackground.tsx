"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import ResponsiveSky, { type SkyMeteor } from "./ResponsiveSky";
import "./sky.css";
import type { SceneProps } from "../core/types";

export default function StarryBackground({ active, pathname }: SceneProps) {
  const [meteor, setMeteor] = useState<SkyMeteor | null>(null);
  const requestMeteorRef = useRef<(point: { x: number; y: number }) => boolean>(
    () => false,
  );
  const meteorId = useRef(0);
  const requestMeteor = useCallback(
    (point: { x: number; y: number }) => requestMeteorRef.current(point),
    [],
  );
  useEffect(() => {
    setMeteor(null);
    requestMeteorRef.current = () => false;
    if (!active) return;
    let next: ReturnType<typeof setTimeout>;
    let finish: ReturnType<typeof setTimeout>;
    let lastMeteor = -Infinity;
    const emit = (point?: { x: number; y: number }) => {
      const now = Date.now();
      if (now - lastMeteor < 8000) return false;
      lastMeteor = now;
      setMeteor({
        id: ++meteorId.current,
        left: point
          ? `${Math.min(96, ((point.x + 100) / document.documentElement.clientWidth) * 100)}%`
          : `${45 + Math.random() * 50}%`,
        top: point
          ? `${Math.max(3, ((point.y - 70) / innerHeight) * 100)}%`
          : `${3 + Math.random() * 22}%`,
        createdAt: now,
        interactive: Boolean(point),
      });
      clearTimeout(finish);
      finish = setTimeout(() => setMeteor(null), 1300);
      clearTimeout(next);
      schedule();
      return true;
    };
    const schedule = () => {
      next = setTimeout(
        () => {
          if (!emit()) schedule();
        },
        20000 + Math.random() * 20000,
      );
    };
    requestMeteorRef.current = emit;
    schedule();
    return () => {
      requestMeteorRef.current = () => false;
      clearTimeout(next);
      clearTimeout(finish);
    };
  }, [active, pathname]);

  return (
    <div className="night-sky absolute inset-0">
      <ResponsiveSky
        active={active}
        interactive={pathname === "/"}
        onMeteor={requestMeteor}
      />

      {active && meteor && (
        <span
          key={meteor.id}
          className="meteor"
          data-source={meteor.interactive ? "interaction" : "ambient"}
          style={{
            top: meteor.top,
            left: meteor.left,
          }}
        />
      )}
    </div>
  );
}
