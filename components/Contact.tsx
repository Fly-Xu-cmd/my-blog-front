"use client";
import Image from "next/image";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { Button } from "./controls/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
} from "./ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { useSiteConfig } from "./SiteConfig";

const CONTACTS = [
  {
    key: "wechat",
    name: "微信",
    icon: "\ue600",
    color: "text-green-600",
  },
  {
    key: "qq",
    name: "QQ",
    icon: "\ue882",
    color: "text-(--color-gradient-mid)",
  },
];

export default function Contact() {
  const site = useSiteConfig();
  return (
    <div className="flex items-center justify-center gap-1">
      {CONTACTS.filter((contact) =>
        contact.key === "wechat" ? site.wechatQr : site.qqQr,
      ).map((contact) => (
        <Popover key={contact.key}>
          <PopoverTrigger
            render={<Button size="icon" aria-label={contact.name + "二维码"} />}
          >
            <i
              aria-hidden="true"
              className={"iconfont !text-[26px] " + contact.color}
            >
              {contact.icon}
            </i>
          </PopoverTrigger>
          <PopoverContent
            data-ui-overlay=""
            align="end"
            className="max-h-(--available-height) w-auto max-w-[calc(100vw-2rem)] items-center overflow-y-auto p-4 text-center"
          >
            <PopoverTitle>{contact.name}二维码</PopoverTitle>
            <Image
              src={contact.key === "wechat" ? site.wechatQr : site.qqQr}
              unoptimized
              alt={contact.name + "二维码"}
              width={176}
              height={176}
              className="h-auto max-h-[max(8rem,calc(var(--available-height)-9rem))] w-44 shrink-0 object-contain"
            />
            <p>扫码添加{contact.name}</p>
            <PopoverPrimitive.Close render={<Button variant="link" />}>
              关闭
            </PopoverPrimitive.Close>
          </PopoverContent>
        </Popover>
      ))}
      {site.github && (
        <Tooltip>
          <TooltipTrigger
            render={
              <a
                className="ui-button"
                data-size="icon"
                href={site.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
              />
            }
          >
            <i aria-hidden="true" className="iconfont !text-[26px]">
              {"\ue885"}
            </i>
          </TooltipTrigger>
          <TooltipContent>GitHub</TooltipContent>
        </Tooltip>
      )}
      {site.email && (
        <a className="ui-button" href={"mailto:" + site.email}>
          邮件联系
        </a>
      )}
    </div>
  );
}
