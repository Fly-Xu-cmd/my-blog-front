"use client";
import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Contact from "@/components/Contact";
import ThemeToggle from "@/components/ThemeToggle";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X, Search } from "lucide-react";
import { Button, Drawer } from "antd";
import { useSiteConfig } from "./SiteConfig";
import { markHistoryNavigation } from "@/lib/reading-position";
const SearchDialog = dynamic(() => import("./SearchDialog"), { ssr: false });

const NAV_ITEMS = [
  { path: "/", label: "首页", icon: "\ue606" },
  { path: "/allBlogs", label: "博客", icon: "\ue634" },
  { path: "/allStatus", label: "动态", icon: "\ue61d" },
  { path: "/notes", label: "笔记", icon: "\ue612" },
  { path: "/archive", label: "归档", icon: "\ue61d" },
  { path: "/subscribe", label: "订阅", icon: "\ue612" },
  { path: "/about", label: "关于我", icon: "\ue63d" },
];

/**
 * 网站顶部导航栏组件
 * 毛玻璃吸顶 + 渐变 active 指示 + 主题切换
 */
export default function Header() {
  const site = useSiteConfig();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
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
  const isActive = (path: string) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-[9999] w-full border-b border-(--color-divider) bg-(--color-header) site-header">
      <div className="flex justify-between px-5 md:px-9 h-16 items-center max-w-[1160px] mx-auto">
        {/* 标题（头像 + 站点名） */}
        <Link
          href="/"
          className="min-w-0 flex items-center gap-2.5"
          title={site.name}
        >
          <Image
            src={site.avatar}
            alt={site.author + "的头像"}
            unoptimized
            width={36}
            height={36}
            className="w-9 h-9 shrink-0 rounded-full object-cover ring-2 ring-(--color-divider)"
          />
          <span className="max-w-[55vw] lg:max-w-60 truncate text-xl font-semibold text-(--color-text)">
            {site.name}
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex h-full items-center">
          <ul className="flex h-full items-center list-none m-0 p-0 gap-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.path} className="h-full flex items-center">
                <Link
                  href={item.path}
                  aria-current={isActive(item.path) ? "page" : undefined}
                  className={`relative flex h-full items-center px-2.5 text-sm font-medium transition-colors ${
                    isActive(item.path)
                      ? "text-(--color-link)"
                      : "text-(--color-muted) hover:text-(--color-text)"
                  }`}
                >
                  {item.label}
                  {isActive(item.path) && (
                    <span className="absolute inset-x-2.5 -bottom-px h-0.5 bg-(--color-highlight)" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* 右侧：主题切换 + 联系方式 + 移动菜单 */}
        <div className="flex items-center gap-2">
          <Button
            type="text"
            shape="circle"
            icon={<Search size={19} />}
            aria-label="搜索"
            aria-haspopup="dialog"
            title="搜索（Ctrl / ⌘ K）"
            onClick={() => setSearchOpen(true)}
          />
          <ThemeToggle />
          <div className="hidden lg:block">
            <Contact />
          </div>
          <div className="lg:hidden">
            <Button
              type="text"
              shape="circle"
              icon={isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="网站导航"
              aria-expanded={isMobileMenuOpen}
            />
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <Drawer
        title={
          <div className="flex items-center gap-2 py-1">
            <span className="w-1 h-5 bg-gradient-to-b from-(--color-highlight) to-(--color-gradient-end) rounded-full" />
            <span className="text-lg font-bold text-(--color-text)">
              网站导航
            </span>
          </div>
        }
        placement="right"
        onClose={() => setIsMobileMenuOpen(false)}
        open={isMobileMenuOpen}
        styles={{
          wrapper: { boxShadow: "var(--shadow-popup)" },
          body: { padding: "12px 0" },
          header: {
            borderBottom: "1px solid var(--color-divider)",
            padding: "16px 24px",
          },
        }}
        width={280}
      >
        <div className="flex flex-col h-full bg-(--color-panel)">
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
                  <i className="iconfont mr-3 text-lg" aria-hidden="true">
                    {item.icon}
                  </i>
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
      </Drawer>
      {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}
    </header>
  );
}
