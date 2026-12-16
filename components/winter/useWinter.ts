import { useEffect, useState, type RefObject } from "react";

export function useWinter(header: RefObject<HTMLElement | null>) {
  const [season, setSeason] = useState(false);

  useEffect(() => {
    let timer: number;
    const checkDate = () => {
      const now = new Date();
      setSeason([11, 0, 1].includes(now.getMonth()));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = window.setTimeout(checkDate, midnight.getTime() - now.getTime());
    };
    checkDate();
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const element = header.current;
    if (!element || !season) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    const load = async () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", load);
      try {
        const { startSnow } = await import("./snow");
        if (!disposed) stop = startSnow(element);
      } catch {
        // Header navigation remains usable if the optional chunk is unavailable.
      }
    };
    document.addEventListener("visibilitychange", load);
    void load();
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", load);
      stop?.();
    };
  }, [header, season]);
}
