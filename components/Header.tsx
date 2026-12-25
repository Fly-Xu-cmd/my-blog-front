"use client";
import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Contact from "@/components/Contact";
import ThemeToggle from "@/components/ThemeToggle";
import { useWinter } from "./winter/useWinter";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Archive,
  House,
  Menu,
  Newspaper,
  NotebookPen,
  Radio,
  Rss,
  Search,
  UserRound,
} from "lucide-react";
import { Button, CloseButton } from "./controls/button";
import {
  Sheet,
  SheetTrigger,
  SheetTitle,
  SheetContent,
  SheetClose,
} from "./ui/sheet";
import { useSiteConfig } from "./SiteConfig";
import { defaultSite } from "@/lib/site-default";
import { markHistoryNavigation } from "@/lib/reading-position";
const SearchDialog = dynamic(() => import("./SearchDialog"), { ssr: false });

const NAV_ITEMS = [
  { path: "/allBlogs", label: "博客", icon: Newspaper },
  { path: "/allStatus", label: "动态", icon: Radio },
  { path: "/notes", label: "笔记", icon: NotebookPen },
  { path: "/archive", label: "归档", icon: Archive },
  { path: "/subscribe", label: "订阅", icon: Rss },
  { path: "/about", label: "关于我", icon: UserRound },
];

const DESKTOP_ITEMS = NAV_ITEMS.filter((item) => item.path !== "/subscribe");

export default function Header() {
  const site = useSiteConfig();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  useWinter(header);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", shortcut);
    window.addEventListener("popstate", markHistoryNavigation);
    return () => {
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener("popstate", markHistoryNavigation);
    };
  }, []);
  const activePath =
    pathname.startsWith("/posts/") || pathname.startsWith("/series/")
      ? "/allBlogs"
      : pathname.startsWith("/status/")
        ? "/allStatus"
        : "/" + pathname.split("/")[1];
  const isActive = (path: string) => path === activePath;

  return (
    <header
      ref={header}
      className="sticky top-0 z-[9999] w-full border-b border-(--color-divider) bg-(--color-header) site-header"
    >
      <div className="flex justify-between px-5 md:px-9 h-16 items-center max-w-[1160px] mx-auto">
        {/* 标题（头像 + 站点名） */}
        <Link
          href="/"
          aria-label={site.name + "，首页"}
          aria-current={isActive("/") ? "page" : undefined}
          className="site-home flex min-w-0 min-h-13 items-center gap-3.5 text-(--color-text)"
          title={isActive("/") ? site.name : undefined}
        >
          <span className="relative shrink-0">
            <Image
              data-snow="avatar"
              src={site.avatar}
              alt={site.author + "的头像"}
              unoptimized={site.avatar !== defaultSite.avatar}
              width={36}
              height={36}
              className="size-9 rounded-full object-cover ring-2 ring-(--color-divider)"
            />
            <span className="home-mark" aria-hidden="true">
              <House className="size-3.5" />
            </span>
            {!isActive("/") && (
              <span className="home-hint" aria-hidden="true">返回首页</span>
            )}
          </span>
          <span
            data-snow="brand"
            className="max-w-[55vw] lg:max-w-60 truncate text-xl max-[22.5rem]:text-lg font-semibold"
          >
            {site.name}
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex h-full items-center">
          <ul className="flex h-full items-center list-none m-0 p-0 gap-3">
            {DESKTOP_ITEMS.map((item) => (
              <li key={item.path} className="h-full flex items-center">
                <Link
                  href={item.path}
                  aria-current={isActive(item.path) ? "page" : undefined}
                  className={`relative flex h-full items-center px-2.5 text-sm font-medium ${
                    isActive(item.path)
                      ? "text-(--color-link)"
                      : "text-(--color-muted) hover:text-(--color-text)"
                  }`}
                >
                  <span data-snow="label">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* 右侧工具与移动导航 */}
        <div data-snow-tools="" className="flex shrink-0 items-center gap-1">
          <Button
            size="icon"
            ref={searchTrigger}
            aria-label="搜索"
            aria-haspopup="dialog"
            title="搜索（Ctrl / ⌘ K）"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="size-5" />
          </Button>
          <ThemeToggle />
          <div className="hidden lg:block">
            <Link
              href="/subscribe"
              aria-label="订阅"
              title="RSS 订阅"
              aria-current={isActive("/subscribe") ? "page" : undefined}
              className="ui-button"
              data-size="icon"
            >
              <Rss className="size-5" />
            </Link>
          </div>
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  size="icon"
                  className="lg:hidden"
                  aria-label="网站导航"
                />
              }
            >
              <Menu className="size-6" />
            </SheetTrigger>
            <SheetContent
              side="right"
              data-ui-overlay=""
              showCloseButton={false}
              className="gap-0 overflow-y-auto border-(--color-divider) text-base data-[side=right]:w-[min(17.5rem,92vw)]"
            >
              <SheetTitle className="flex items-center gap-2 border-b border-(--color-divider) py-5 pr-12 pl-6 text-lg font-semibold">
                <span className="w-1 h-5 bg-gradient-to-b from-(--color-highlight) to-(--color-gradient-end) rounded-full" />
                网站导航
              </SheetTitle>
              <div className="flex flex-col flex-1 bg-(--color-panel)">
                <ul className="flex flex-col py-2 px-4 space-y-1 m-0 list-none">
                  {NAV_ITEMS.map((item) => (
                    <li key={item.path}>
                      <Link
                        href={item.path}
                        aria-current={isActive(item.path) ? "page" : undefined}
                        className={`flex items-center px-4 py-3 rounded-(--radius-xl) transition-colors ${
                          isActive(item.path)
                            ? "bg-(--color-active) text-(--color-link) font-semibold"
                            : "text-(--color-text) hover:bg-(--color-hover)"
                        }`}
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        <item.icon className="size-5 mr-3" aria-hidden="true" />
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto p-6 border-t border-(--color-divider)">
                  <div className="text-xs uppercase tracking-wider mb-4 font-semibold px-2 text-(--color-muted)">
                    联系方式
                  </div>
                  <Contact />
                </div>
              </div>
              <SheetClose render={<CloseButton />} />
            </SheetContent>
          </Sheet>
        </div>
      </div>
      {searchOpen && (
        <SearchDialog
          trigger={searchTrigger}
          onClose={() => setSearchOpen(false)}
        />
      )}
    </header>
  );
}
