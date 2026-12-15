"use client";
import Image from "next/image";
import { Button } from "./ui/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
  PopoverClose,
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
          <PopoverContent align="end" className="text-center">
            <PopoverTitle className="mb-2">{contact.name}二维码</PopoverTitle>
            <Image
              src={contact.key === "wechat" ? site.wechatQr : site.qqQr}
              unoptimized
              alt={contact.name + "二维码"}
              width={176}
              height={176}
              className="h-auto w-44"
            />
            <p className="mt-2">扫码添加{contact.name}</p>
            <PopoverClose render={<Button variant="link" />}>关闭</PopoverClose>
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
