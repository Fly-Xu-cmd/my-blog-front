"use client";
import React, { useEffect, useState } from "react";
import { useSiteConfig } from "./SiteConfig";
import Contact from "./Contact";
import RuomuMark from "./icons/RuomuMark";

/** analytics:beat 事件携带的统计数据 */
interface StatsDetail {
  online: number;
  pv: number;
  uv: number;
}

/**
 * 站点页脚组件
 * 监听 AnalyticsTracker 广播的 analytics:beat 自定义事件，
 * 展示全站 PV / UV / 当前在线人数及版权信息（初始显示 "-"）。
 */
export default function Footer() {
  const site = useSiteConfig();
  const [stats, setStats] = useState<StatsDetail | null>(null);

  useEffect(() => {
    /**
     * 处理心跳广播事件，更新统计数据
     * @param event analytics:beat 事件对象
     */
    const handleBeat = (event: Event) => {
      const detail = (event as CustomEvent<StatsDetail>).detail;
      if (detail) {
        setStats(detail);
      }
    };

    window.addEventListener("analytics:beat", handleBeat);
    return () => {
      window.removeEventListener("analytics:beat", handleBeat);
    };
  }, []);

  return (
    <footer className="site-footer">
      <div className="flex items-center gap-3">
        <RuomuMark />
        <div>
          <p className="text-sm font-medium text-(--color-text)">
            © {new Date().getFullYear()} {site.name}
          </p>
          <p className="mt-1 text-xs tabular-nums">
            总访问 {stats?.pv ?? "-"} · 访客 {stats?.uv ?? "-"} · 在线{" "}
            {stats?.online ?? "-"}
          </p>
        </div>
      </div>
      <Contact />
    </footer>
  );
}
