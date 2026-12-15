"use client";

import { ChevronDown, ListTree } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, CloseButton } from "./controls/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
import type { markdownHeadings } from "@/lib/markdown";

type Headings = ReturnType<typeof markdownHeadings>;

function useCurrentHeading(headings: Headings) {
  const [current, setCurrent] = useState("");
  useEffect(() => {
    const article = document.getElementById("article");
    const nodes = headings
      .map(({ id }) => document.getElementById(id))
      .filter((node): node is HTMLElement => !!node);
    if (!article || !nodes.length) return;

    let frame = 0;
    let offset = 0;
    function update() {
      frame = 0;
      // Read live positions so an image or diagram changing height can't stale the index.
      let low = 0,
        high = nodes.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (nodes[mid].getBoundingClientRect().top <= offset) low = mid + 1;
        else high = mid;
      }
      let id = nodes[low - 1]?.id ?? "";
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1) {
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
  return current;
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
  const current = useCurrentHeading(headings);
  const [open, setOpen] = useState(false);
  const pending = useRef("");
  const title = headings.find((h) => h.id === current)?.title;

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
          render={<Button className="toc-trigger" aria-label="打开文章目录" />}
        >
          <ListTree className="size-4 shrink-0" />
          目录
          <span className="min-w-0 flex-1 truncate text-left">
            {title || `共 ${headings.length} 节`}
          </span>
          <ChevronDown className="size-4 shrink-0" />
        </SheetTrigger>
        <SheetContent
          side="bottom"
          data-ui-overlay=""
          className="toc-sheet"
          showCloseButton={false}
          finalFocus={() => document.getElementById(pending.current) ?? true}
        >
          <SheetTitle>文章目录</SheetTitle>
          <SheetClose render={<CloseButton aria-label="关闭文章目录" />} />
          <TocLinks
            headings={headings}
            current={current}
            onChoose={(id) => {
              pending.current = id;
              setOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>
    </aside>
  );
}
