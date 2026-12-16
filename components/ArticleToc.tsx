"use client";

import { ChevronDown, ListTree } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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

function useTocState(headings: Headings) {
  const [current, setCurrent] = useState("");
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const article = document.getElementById("article");
    const nodes = headings
      .map(({ id }) => document.getElementById(id))
      .filter((node): node is HTMLElement => !!node);
    if (!article || !nodes.length) return;

    let frame = 0;
    let offset = 0;
    const desktop = matchMedia("(min-width: 64rem)");
    let pivot = scrollY;
    let collapsed = false;
    function update() {
      frame = 0;
      const end = document.documentElement.scrollHeight - innerHeight;
      const y = Math.max(0, Math.min(scrollY, end));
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
      // Read live positions so an image or diagram changing height can't stale the index.
      let low = 0,
        high = nodes.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (nodes[mid].getBoundingClientRect().top <= offset) low = mid + 1;
        else high = mid;
      }
      let id = nodes[low - 1]?.id ?? "";
      if (scrollY >= end - 1) {
        // Several short final sections can share the same scroll destination.
        const target = nodes.find((n) => "#" + n.id === location.hash);
        id =
          target && target.getBoundingClientRect().top >= offset - 2
            ? target.id
            : scrollY > 0
              ? nodes[nodes.length - 1].id
              : id;
      }
      setCurrent(id);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function measure() {
      offset = parseFloat(getComputedStyle(nodes[0]).scrollMarginTop) + 1;
      schedule();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(article);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("hashchange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      window.removeEventListener("hashchange", schedule);
    };
  }, [headings]);
  return { current, compact };
}

function TocLinks({
  headings,
  current,
  onChoose,
}: {
  headings: Headings;
  current: string;
  onChoose?: (id: string) => void;
}) {
  const list = useRef<HTMLElement>(null);
  const rootLevel = Math.min(...headings.map((heading) => heading.level));

  useLayoutEffect(() => {
    const nav = list.current;
    if (!nav) return;
    function reveal() {
      const link = nav?.querySelector('[aria-current="location"]');
      if (!link || !nav || !nav.clientHeight) return;
      const box = nav.getBoundingClientRect();
      const item = link.getBoundingClientRect();
      // Only move the list, never scroll the surrounding article.
      if (item.top < box.top || item.bottom > box.bottom)
        nav.scrollTop +=
          item.top - box.top - Math.max(0, (box.height - item.height) / 2);
    }
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [current]);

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
          aria-current={id === current ? "location" : undefined}
          className={level === rootLevel ? "toc-section" : undefined}
          style={{ paddingInlineStart: 14 + (level - rootLevel) * 14 }}
          onClick={
            onChoose &&
            ((event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              onChoose(id);
            })
          }
        >
          {title}
        </a>
      ))}
    </nav>
  );
}

export default function ArticleToc({ headings }: { headings: Headings }) {
  const { current, compact } = useTocState(headings);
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

  return (
    <aside className="article-toc">
      <div className="toc-desktop">
        <h2>文章目录</h2>
        <TocLinks headings={headings} current={current} />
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
