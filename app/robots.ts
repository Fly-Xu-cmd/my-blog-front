import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

/**
 * 生成 /robots.txt
 * 允许抓取前台页面，禁止抓取 API 与编辑页，并声明 sitemap 地址
 * @returns robots 规则
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },
    // 旧 /sitemap.xml 在 Google 侧抓取调度卡死（GSC 长期“无法抓取”），
    // 已换用内容一致的 /sitemap-main.xml 并提交成功，robots 同步指向新地址。
    sitemap: absoluteUrl("/sitemap-main.xml"),
  };
}
