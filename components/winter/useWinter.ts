import { useEffect, useState, type RefObject } from "react";

const key = "header-snow-disabled";

export function useWinter(header: RefObject<HTMLElement | null>) {
  const [season, setSeason] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    let timer: number;
    const checkDate = () => {
      const now = new Date();
      setSeason([11, 0, 1].includes(now.getMonth()));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = window.setTimeout(checkDate, midnight.getTime() - now.getTime());
    };
    const sync = () => {
      try {
        setEnabled(localStorage.getItem(key) !== "1");
      } catch {
        // Private browsing can still use an in-memory choice.
      }
    };
    checkDate();
    sync();
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    const element = header.current;
    if (!element || !season || !enabled) return;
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
  }, [header, season, enabled]);

  return season
    ? {
        enabled,
        setEnabled(value: boolean) {
          setEnabled(value);
          try {
            if (value) localStorage.removeItem(key);
            else localStorage.setItem(key, "1");
          } catch {
            // The current page still works without storage.
          }
        },
      }
    : null;
}
