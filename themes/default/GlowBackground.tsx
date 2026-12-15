"use client";
import { useEffect, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { glow, sample } from "./scene";

interface GlowOrb {
  id: number;
  left: number;
  top: number;
  size: number; // vh 直径
  tint: string;
  peak: number; // 最大不透明度
  duration: number; // 单次显隐周期（s）
  delay: number; // 起步延迟（s）
  repeatDelay: number; // 隐去后的间歇（s）
  driftX: number; // 横向漂移（px）
  driftY: number; // 纵向漂移（px）
}

/**
 * 单团光晕：外层负责“时隐时现 + 漂移”的无限循环动画；
 * 内层叠加鼠标“吹拂”偏移（光标越近影响越大，弹性跟随、平滑回位）。
 */
function GlowOrbView({
  orb,
  mouseX,
  mouseY,
}: {
  orb: GlowOrb;
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
}) {
  const offset = useTransform([mouseX, mouseY], (latest) => {
    if (typeof window === "undefined") return { x: 0, y: 0 };
    const [mx, my] = latest as [number, number];
    const cx = (orb.left / 100) * window.innerWidth;
    const cy = (orb.top / 100) * window.innerHeight;
    const dx = cx - mx;
    const dy = cy - my;
    const dist = Math.hypot(dx, dy);
    const f = Math.max(0, 1 - dist / 340); // 340px 内开始受影响
    const s = f * f * 46; // 平方衰减，最大偏移约 46px
    return dist > 1
      ? { x: (dx / dist) * s, y: (dy / dist) * s }
      : { x: 0, y: 0 };
  });
  const springCfg = { stiffness: 110, damping: 16, mass: 0.7 };
  const ox = useSpring(
    useTransform(offset, (o) => o.x),
    springCfg,
  );
  const oy = useSpring(
    useTransform(offset, (o) => o.y),
    springCfg,
  );

  return (
    <div
      className="absolute"
      style={{
        left: `${orb.left}%`,
        top: `${orb.top}%`,
        transform: "translate(-50%, -50%)",
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{
          opacity: [0, orb.peak, orb.peak * 0.45, 0],
          scale: [0.7, 1.12, 0.96, 0.72],
          x: [0, orb.driftX * 0.35, orb.driftX * 0.7, orb.driftX],
          y: [0, orb.driftY * 0.4, orb.driftY * 0.75, orb.driftY],
        }}
        transition={{
          duration: orb.duration,
          delay: orb.delay,
          times: [0, 0.32, 0.68, 1],
          ease: "easeInOut",
          repeat: Infinity,
          repeatDelay: orb.repeatDelay,
        }}
      >
        <motion.div
          style={{
            width: `${orb.size}vh`,
            height: `${orb.size}vh`,
            borderRadius: "9999px",
            background: `radial-gradient(circle, ${orb.tint} 0%, color-mix(in srgb, ${orb.tint} 35%, transparent) 45%, transparent 72%)`,
            filter: "blur(var(--glow-blur))",
            x: ox,
            y: oy,
          }}
        />
      </motion.div>
    </div>
  );
}

function makeOrbs(): GlowOrb[] {
  return glow.zones.map((zone, id) => ({
    id,
    left: sample(zone.left),
    top: sample(zone.top),
    size: sample(glow.sizeVh),
    tint: `var(--glow-color-${id + 1})`,
    peak: sample(glow.peak),
    duration: sample(glow.durationSec),
    delay: sample(glow.delaySec),
    repeatDelay: sample(glow.pauseSec),
    driftX: sample(glow.driftX),
    driftY: sample(glow.driftY),
  }));
}

export default function GlowBackground() {
  const [glowOrbs] = useState(makeOrbs);
  // 鼠标位置（供光晕“吹拂”联动）
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [mouseX, mouseY]);

  return (
    <div className="glow-orbs">
      {glowOrbs.map((g) => (
        <GlowOrbView key={g.id} orb={g} mouseX={mouseX} mouseY={mouseY} />
      ))}
    </div>
  );
}
