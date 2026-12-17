'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useTheme } from '@/themes/core/ThemeProvider';
import { readDiagramTheme } from '@/themes/core/mermaid';
import type { ColorMode } from '@/themes/core/types';

type Diagram = { source: string; palette: string; svg: string };

export default function MermaidBlock({ source }: { source: string }) {
  const { mode, ready: themeReady } = useTheme();
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const ref = useRef<HTMLDivElement>(null);
  // Keep at most one SVG per mode for this diagram's lifetime.
  const diagrams = useRef<Partial<Record<ColorMode, Diagram>>>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!themeReady) return;
    let active = true;
    void (async () => {
      try {
        const themeVariables = readDiagramTheme(document.documentElement, mode);
        const palette = JSON.stringify(themeVariables);
        const cached = diagrams.current[mode];
        if (cached?.source === source && cached.palette === palette && ref.current) {
          ref.current.innerHTML = cached.svg;
          setReady(true);
          return;
        }
        const { default: mermaid } = await import('mermaid');
        if (!active) return;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          themeVariables,
        });
        const rendered = await mermaid.render('mermaid' + id + mode, source);
        if (active && ref.current) {
          diagrams.current[mode] = { source, palette, svg: rendered.svg };
          ref.current.innerHTML = rendered.svg;
          setReady(true);
        }
      } catch {
        if (active) setReady(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [source, id, mode, themeReady]);
  return (
    <div>
      <pre hidden={ready}>
        <code>{source}</code>
      </pre>
      <div ref={ref} hidden={!ready} role="img" aria-label="Mermaid 图表" />
    </div>
  );
}
