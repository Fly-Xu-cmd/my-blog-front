"use client";
import { useEffect, useState } from "react";
export default function ReadingTools({ path }: { path: string }) {
  const [views, setViews] = useState<number | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    void fetch("/api/analytics/views?path=" + encodeURIComponent(path), {
      signal: abort.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => {
        if (r) setViews(r.views);
      })
      .catch(() => {});
    return () => abort.abort();
  }, [path]);
  return <span>{views === null ? "—" : views} 次阅读</span>;
}
