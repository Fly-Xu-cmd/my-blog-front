"use client";

import { ArrowUpToLine, BookOpen, ChevronDown, ListTree } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
  const [destination, setDestination] = useState("");
  const jump = useRef<(id: string) => void>(null);
  const selectAnchor = useCallback((id: string) => jump.current?.(id), []);
  useEffect(() => {
    // A refreshed article can replace the headings during a pinned jump.
    setDestination("");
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

    let anchor = "";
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
      const targetId = anchor;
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
    // Pin only explicit desktop clicks. Deep links and history must also
    // release the last-screen clamp when scrolling settles or is interrupted.
    let timer: ReturnType<typeof setTimeout>;
    let pinned = "";
    const release = () => {
      clearTimeout(timer);
      anchor = "";
      if (pinned) setDestination("");
      pinned = "";
    };
    const settle = () => {
      if (!anchor) return;
      clearTimeout(timer);
      timer = setTimeout(release, 160);
    };
    const interrupt = (event: Event) => {
      if (!anchor || (nav && event.composedPath().includes(nav))) return;
      if (pinned) window.scrollTo({ top: scrollY, behavior: "instant" });
      release();
    };
    const follow = (id: string) => {
      if (id !== pinned) release();
      anchor = id;
      settle();
      schedule();
    };
    jump.current = (id) => {
      pinned = desktop.matches ? id : "";
      setDestination(pinned);
      follow(id);
    };
    const followHash = () => follow(location.hash.slice(1));
    followHash();
    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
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
    observer.observe(content);
    if (nav) observer.observe(nav);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("hashchange", followHash);
    return () => {
      jump.current = null;
      clearTimeout(timer);
      events.abort();
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      window.removeEventListener("hashchange", followHash);
    };
  }, [headings]);
  return { current, compact, canReturn, meter, selectAnchor, destination };
}

function TocLinks({
  headings,
  indices,
  current,
  onChoose,
  destination = "",
  selectAnchor,
}: {
  headings: Headings;
  indices: Map<string, number>;
  current: string;
  destination?: string;
  onChoose?: (id: string) => void;
  selectAnchor?: (id: string) => void;
}) {
  const list = useRef<HTMLElement>(null);
  const highlighted = destination || current;
  const lastHighlight = useRef("");

  useLayoutEffect(() => {
    const link = list.current?.children[indices.get(highlighted) ?? -1];
    link?.setAttribute("aria-current", "location");
    return () => link?.removeAttribute("aria-current");
  }, [indices, highlighted]);

  useLayoutEffect(() => {
    const nav = list.current;
    const changed = lastHighlight.current !== highlighted;
    lastHighlight.current = highlighted;
    if (!nav || destination) return;
    function reveal() {
      const link = nav?.children[indices.get(highlighted) ?? -1];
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
      if (item.top < box.top + gap) nav.scrollTop += item.top - box.top - gap;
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
  }, [highlighted, destination, onChoose, indices]);

  const links = useMemo(() => {
    const rootLevel = Math.min(...headings.map((heading) => heading.level));
    return headings.map(({ id, level, title }) => (
      <a
        key={id}
        href={"#" + id}
        className={level === rootLevel ? "toc-section" : undefined}
        style={{ paddingInlineStart: 14 + (level - rootLevel) * 14 }}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
            return;
          if (onChoose) {
            event.preventDefault();
            onChoose(id);
          } else {
            selectAnchor?.(id);
          }
        }}
      >
        {title}
      </a>
    ));
  }, [headings, onChoose, selectAnchor]);

  return (
    <nav
      ref={list}
      className="toc-links custom-scrollbar"
      aria-label="文章目录"
    >
      {links}
    </nav>
  );
}

export default function ArticleToc({ headings }: { headings: Headings }) {
  const { current, compact, canReturn, meter, selectAnchor, destination } =
    useTocState(headings);
  const [open, setOpen] = useState(false);
  const pending = useRef("");
  const closeButton = useRef<HTMLButtonElement>(null);
  const indices = useMemo(
    () => new Map(headings.map(({ id }, index) => [id, index])),
    [headings],
  );
  const section = (indices.get(current) ?? 0) + 1;
  const choose = useCallback((id: string) => {
    pending.current = id;
    setOpen(false);
  }, []);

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
          indices={indices}
          current={current}
          destination={destination}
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
          if (location.hash === "#" + id) {
            selectAnchor(id);
            heading.scrollIntoView();
          } else location.hash = id;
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
            indices={indices}
            current={current}
            onChoose={choose}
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
