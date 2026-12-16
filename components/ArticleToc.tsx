"use client";

import { ArrowUpToLine, BookOpen, ChevronDown, ListTree } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motionQuery } from "@/themes/core/preference";
import { Button } from "./controls/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
import type { markdownHeadings } from "@/lib/markdown";

type Headings = ReturnType<typeof markdownHeadings>;

const clamp = (value: number) => Math.max(0, Math.min(1, value));

// A normalized rounded rectangle follows both the capsule and its compact circle.
function ReadingRing() {
  const outline = {
    width: "100%",
    height: "100%",
    rx: "1.375rem",
    pathLength: 1,
  };
  return (
    <svg className="reading-ring" aria-hidden="true" fill="none">
      <rect {...outline} />
      <rect {...outline} className="reading-arc" />
      <rect {...outline} className="reading-tip" />
    </svg>
  );
}

function useTocState(headings: Headings) {
  const [current, setCurrent] = useState("");
  const [compact, setCompact] = useState(false);
  const [canReturn, setCanReturn] = useState(false);
  const meter = useRef<HTMLSpanElement>(null);
  const anchor = useRef("");
  const refresh = useRef<() => void>(null);
  const selectAnchor = useCallback((id: string) => {
    anchor.current = id;
    // Clicking the same fragment may trigger neither hashchange nor scroll.
    // On release keep the landed frame until the reader moves again.
    if (id) refresh.current?.();
  }, []);
  useEffect(() => {
    const content = document.querySelector<HTMLElement>(
      "#article .article-content",
    );
    const indicator = meter.current;
    const container = indicator?.parentElement;
    if (!content || !indicator || !container) return;
    const nav = container.querySelector<HTMLElement>(".toc-desktop nav");
    const ring = container.querySelector<SVGSVGElement>(".reading-ring");
    const nodes = headings.flatMap(({ id }, i) => {
      const node = document.getElementById(id);
      return node
        ? [{ node, link: nav?.children[i] as HTMLElement | undefined }]
        : [];
    });

    let frame = 0;
    let offset = 0;
    const desktop = matchMedia("(min-width: 64rem)");
    let pivot = scrollY;
    let collapsed = false;
    let lastPercent = -1;
    let completed = false;
    let previous: { y: number; line: number } | undefined;
    const update = () => {
      frame = 0;
      const end = document.documentElement.scrollHeight - innerHeight;
      const y = Math.max(0, Math.min(scrollY, end));
      const body = content.getBoundingClientRect();
      const remaining = body.bottom - innerHeight;
      // Count only Markdown. Short articles can end before their first line reaches the header.
      const viewport = Math.max(1, innerHeight - offset);
      const range = body.height - viewport;
      const travel = range > 0 ? range : scrollY + remaining;
      const progress = remaining <= 1 ? 1 : clamp(1 - remaining / travel);
      const percent = Math.floor(progress * 100);
      if (percent !== lastPercent) {
        indicator.setAttribute("aria-valuenow", String(percent));
        lastPercent = percent;
      }
      if (ring && (!headings.length || !desktop.matches)) {
        ring.style.setProperty("--read", String(progress));
        if (progress === 1 && travel > 1 && !completed) {
          ring.classList.add("is-complete");
          completed = true;
        }
      }
      if (!headings.length) {
        const fits = scrollY + remaining <= 1;
        if (container.hidden !== fits) container.hidden = fits;
        setCanReturn(y > 0);
        return;
      }
      // Measure travel from the last turning point, ignoring small reversals.
      pivot = collapsed ? Math.max(pivot, y) : Math.min(pivot, y);
      const nextCompact =
        !desktop.matches &&
        y > 64 &&
        (collapsed ? pivot - y < 16 : y - pivot > 32);
      if (nextCompact !== collapsed) {
        collapsed = nextCompact;
        pivot = y;
        setCompact(collapsed);
      }
      // Final headings may never reach the header. Sweep the reading line
      // down the last screen so they each get a turn before the body ends.
      const stretch = Math.min(viewport * 0.45, travel);
      let line = offset;
      if (stretch > 1 && remaining < stretch) {
        line += viewport * clamp(1 - remaining / stretch);
      }
      // A selected heading takes priority at its anchor or a clamped page end.
      const targetId = desktop.matches ? anchor.current : location.hash.slice(1);
      if (targetId && (line > offset || y >= end - 1)) {
        const target = document.getElementById(targetId);
        if (target && content.contains(target)) {
          const top = target.getBoundingClientRect().top;
          if (Math.abs(top - offset) <= 2 || (y >= end - 1 && top >= offset)) {
            line = top;
          } else if (desktop.matches && target.matches('[id^="heading-"]')) {
            // The hash changes before smooth scrolling starts. Don't let the
            // last-screen sweep pass the destination or surge on a jump back.
            if (top > offset) line = Math.min(line, top);
            else if (previous && y <= previous.y)
              line = Math.min(line, previous.line);
          }
        }
      }
      previous = { y, line };
      // Read live positions so an image or diagram changing height can't stale the index.
      let low = 0,
        high = nodes.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (nodes[mid].node.getBoundingClientRect().top <= line) low = mid + 1;
        else high = mid;
      }
      const index = low - 1;
      const active = nodes[index];
      setCurrent(active?.node.id ?? "");
      if (desktop.matches && nav) {
        if (!active?.link) {
          nav.style.removeProperty("--trail-y");
          return;
        }
        const start = active.node.getBoundingClientRect().top;
        const next =
          nodes[index + 1]?.node.getBoundingClientRect().top ?? body.bottom;
        const fraction = clamp((line - start) / Math.max(1, next - start));
        const position =
          active.link.offsetTop + active.link.offsetHeight * fraction;
        nav.style.setProperty("--trail-y", position + "px");
      }
    };
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const measure = () => {
      previous = undefined;
      offset = parseFloat(getComputedStyle(content).scrollMarginTop) + 1;
      schedule();
    };
    const observer = new ResizeObserver(measure);
    refresh.current = schedule;
    const followHash = () => selectAnchor(location.hash.slice(1));
    followHash();
    observer.observe(content);
    if (nav) observer.observe(nav);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("hashchange", followHash);
    return () => {
      refresh.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      window.removeEventListener("hashchange", followHash);
    };
  }, [headings, selectAnchor]);
  return { current, compact, canReturn, meter, selectAnchor };
}

function TocLinks({
  headings,
  current,
  onChoose,
  selectAnchor,
}: {
  headings: Headings;
  current: string;
  onChoose?: (id: string) => void;
  selectAnchor?: (id: string) => void;
}) {
  const list = useRef<HTMLElement>(null);
  const [destination, setDestination] = useState("");
  const highlighted = destination || current;
  const lastHighlight = useRef("");
  const rootLevel = Math.min(...headings.map((heading) => heading.level));

  // Keep the native anchor jump and let the trail follow the actual scroll.
  // Only the desktop highlight is pinned, including when a click retargets a jump.
  useEffect(() => {
    const nav = list.current;
    if (!destination || !nav) return;
    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    let timer: ReturnType<typeof setTimeout>;
    const release = () => {
      selectAnchor?.("");
      setDestination("");
    };
    const settle = () => {
      clearTimeout(timer);
      timer = setTimeout(release, 160);
    };
    const interrupt = (event: Event) => {
      if (event.composedPath().includes(nav)) return;
      // Some browsers continue a native smooth jump even after a wheel event.
      window.scrollTo({ top: scrollY, behavior: "instant" });
      release();
    };
    // Also covers jumps with no movement and browsers without scrollend.
    settle();
    window.addEventListener("scroll", settle, options);
    window.addEventListener("resize", release, options);
    window.addEventListener("wheel", interrupt, options);
    window.addEventListener("touchstart", interrupt, options);
    window.addEventListener(
      "keydown",
      (event) => {
        if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(event.key))
          interrupt(event);
      },
      options,
    );
    return () => {
      clearTimeout(timer);
      events.abort();
    };
  }, [destination, selectAnchor]);

  useLayoutEffect(() => {
    const nav = list.current;
    const changed = lastHighlight.current !== highlighted;
    lastHighlight.current = highlighted;
    if (!nav || destination) return;
    function reveal() {
      const link = nav?.querySelector('[aria-current="location"]');
      if (!link || !nav || !nav.clientHeight) return;
      const box = nav.getBoundingClientRect();
      const item = link.getBoundingClientRect();
      if (onChoose) {
        // Center the chapter when opening the mobile sheet.
        if (item.top < box.top || item.bottom > box.bottom)
          nav.scrollTop +=
            item.top - box.top - Math.max(0, (box.height - item.height) / 2);
        return;
      }
      // Move only the list, by the smallest distance past the padded edge.
      const gap = Math.min(8, Math.max(0, (box.height - item.height) / 2));
      if (item.top < box.top + gap)
        nav.scrollTop += item.top - box.top - gap;
      else if (item.bottom > box.bottom - gap)
        nav.scrollTop += item.bottom - box.bottom + gap;
    }
    // Releasing a click must not recenter the same link, even at an edge.
    if (changed || onChoose) reveal();
    let height = nav.clientHeight;
    const observer = new ResizeObserver(() => {
      if (nav.clientHeight === height) return;
      height = nav.clientHeight;
      reveal();
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, [highlighted, destination, onChoose]);

  return (
    <nav
      ref={list}
      className="toc-links custom-scrollbar"
      aria-label="文章目录"
    >
      {headings.map(({ id, level, title }) => (
        <a
          key={id}
          href={"#" + id}
          aria-current={id === highlighted ? "location" : undefined}
          className={level === rootLevel ? "toc-section" : undefined}
          style={{ paddingInlineStart: 14 + (level - rootLevel) * 14 }}
          onClick={(event) => {
            if (
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            )
              return;
            if (onChoose) {
              event.preventDefault();
              onChoose(id);
            } else {
              selectAnchor?.(id);
              setDestination(id);
            }
          }}
        >
          {title}
        </a>
      ))}
    </nav>
  );
}

export default function ArticleToc({ headings }: { headings: Headings }) {
  const { current, compact, canReturn, meter, selectAnchor } =
    useTocState(headings);
  const [open, setOpen] = useState(false);
  const pending = useRef("");
  const closeButton = useRef<HTMLButtonElement>(null);
  const section = Math.max(1, headings.findIndex((h) => h.id === current) + 1);

  useEffect(() => {
    if (!open) return;
    const desktop = matchMedia("(min-width: 64rem)");
    const close = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [open]);

  const progress = (
    <span
      ref={meter}
      className="sr-only"
      role="progressbar"
      aria-label="正文阅读进度"
      aria-valuenow={0}
    />
  );
  if (!headings.length) {
    const Icon = canReturn ? ArrowUpToLine : BookOpen;
    return (
      <div className="reading-orbit" hidden>
        {progress}
        <Button
          size="icon"
          aria-label="回到顶部"
          title={canReturn ? "回到顶部" : undefined}
          disabled={!canReturn}
          onClick={() => {
            document
              .querySelector<HTMLElement>("#article h1")
              ?.focus({ preventScroll: true });
            window.scrollTo({
              top: 0,
              behavior: matchMedia(motionQuery).matches ? "instant" : "smooth",
            });
          }}
        >
          <ReadingRing />
          <Icon className="size-[1.125rem]" aria-hidden="true" />
        </Button>
      </div>
    );
  }

  return (
    <aside className="article-toc">
      {progress}
      <div className="toc-desktop">
        <h2>文章目录</h2>
        <TocLinks
          headings={headings}
          current={current}
          selectAnchor={selectAnchor}
        />
      </div>
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (next) pending.current = "";
          setOpen(next);
        }}
        onOpenChangeComplete={(visible) => {
          // Wait for the modal scroll lock to release before following the anchor.
          if (visible || !pending.current) return;
          const id = pending.current;
          const heading = document.getElementById(id);
          if (!heading) return;
          heading.focus({ preventScroll: true });
          if (location.hash === "#" + id) heading.scrollIntoView();
          else location.hash = id;
        }}
      >
        <SheetTrigger
          render={
            <Button
              className="toc-trigger"
              data-compact={compact || undefined}
              aria-label="打开文章目录"
              aria-description={`第 ${section} 节，共 ${headings.length} 节`}
            />
          }
        >
          <ReadingRing />
          <ListTree className="size-[1.125rem] shrink-0" />
          <span className="toc-label">
            <span className="flex items-center gap-2 overflow-hidden">
              <span className="pl-2">目录</span>
              <span className="toc-count">
                {section}/{headings.length}
              </span>
            </span>
          </span>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          data-ui-overlay=""
          className="toc-sheet"
          showCloseButton={false}
          initialFocus={closeButton}
          finalFocus={() => document.getElementById(pending.current) ?? true}
        >
          <SheetTitle>文章目录</SheetTitle>
          <TocLinks
            headings={headings}
            current={current}
            onChoose={(id) => {
              pending.current = id;
              setOpen(false);
            }}
          />
          <SheetClose
            render={<Button ref={closeButton} className="toc-close" />}
          >
            <ChevronDown className="size-4" />
            收起目录
          </SheetClose>
        </SheetContent>
      </Sheet>
    </aside>
  );
}
