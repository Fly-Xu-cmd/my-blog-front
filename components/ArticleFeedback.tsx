"use client";
import { SquarePen, Share2, LoaderCircle } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { Button, CloseButton } from "./controls/button";
import { Input } from "./controls/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "./ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { ToastProvider, useMessage } from "./controls/toast";
import { useEffect, useRef, useState } from "react";
type Props = {
  resource: "post" | "note";
  contentId: number;
  title: string;
  description: string;
  path: string;
};
const emptyDraft = {
  type: "CORRECTION",
  message: "",
  contact: "",
  website: "",
};

function submissionId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export default function ArticleFeedback(props: Props) {
  return (
    <ToastProvider>
      <ArticleActions {...props} />
    </ToastProvider>
  );
}

function ArticleActions({
  resource,
  contentId,
  title,
  description,
  path,
}: Props) {
  const message = useMessage();
  const [open, setOpen] = useState(false),
    [sending, setSending] = useState(false),
    [error, setError] = useState("");
  const [draft, setDraft] = useState(emptyDraft);
  const [nativeShare, setNativeShare] = useState(false);
  useEffect(() => setNativeShare(typeof navigator.share === "function"), []);
  const pending = useRef(false),
    key = useRef({ hash: "", id: "" });
  const submit = async () => {
    if (pending.current) return;
    if (!draft.message.trim()) {
      setError("请填写具体内容");
      return;
    }
    pending.current = true;
    setSending(true);
    setError("");
    const payload = {
      resource,
      contentId,
      type: draft.type,
      message: draft.message.trim(),
      contact: draft.contact.trim(),
      website: draft.website,
    };
    const hash = JSON.stringify(payload);
    try {
      if (key.current.hash !== hash) {
        key.current = { hash, id: submissionId() };
      }
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, submissionId: key.current.id }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(
          response.status === 429
            ? "反馈提交较频繁，请稍后重试。"
            : data.error || "提交失败",
        );
      message.success("反馈已私下送达，谢谢你帮忙完善这篇内容。");
      setOpen(false);
      setDraft(emptyDraft);
      key.current = { hash: "", id: "" };
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "网络异常，输入已保留，请手动重试。",
      );
    } finally {
      pending.current = false;
      setSending(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(path, location.origin).href);
      message.success("文章链接已复制");
    } catch {
      message.error("复制失败，请从浏览器地址栏复制链接。");
    }
  };
  const share = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title,
        text: description,
        url: new URL(path, location.origin).href,
      });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        message.error("分享失败，可以复制文章链接。");
    }
  };
  return (
    <div className="ml-auto flex gap-0.5" role="group" aria-label="文章操作">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (pending.current) return;
          if (next) setError("");
          setOpen(next);
        }}
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <DialogTrigger
                render={<Button size="icon" aria-label="纠错与反馈" />}
              />
            }
          >
            <SquarePen className="size-4" />
          </TooltipTrigger>
          <TooltipContent>纠错与反馈</TooltipContent>
        </Tooltip>
        <DialogContent
          data-ui-overlay=""
          showCloseButton={false}
          className="flex flex-col p-6 sm:max-w-lg"
        >
          <DialogTitle className="pr-10 text-lg font-semibold">
            纠错与反馈
          </DialogTitle>
          <DialogDescription>
            仅作者在后台可见，不会公开展示。无需登录，邮箱选填；这不是即时客服。
          </DialogDescription>
          {error && (
            <p role="alert" className="text-sm text-(--color-error)">
              {error}
            </p>
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <fieldset disabled={sending} className="grid min-w-0 gap-4 text-sm">
              <label className="grid gap-1.5">
                反馈类型
                <select
                  className="ui-input"
                  name="type"
                  value={draft.type}
                  onChange={(e) => setDraft({ ...draft, type: e.target.value })}
                >
                  <option value="CORRECTION">内容纠错</option>
                  <option value="QUESTION">阅读疑问</option>
                  <option value="OTHER">其他建议</option>
                </select>
              </label>
              <div>
                <label className="grid gap-1.5">
                  反馈内容
                  <textarea
                    className="ui-input resize-y"
                    rows={5}
                    required
                    maxLength={2000}
                    name="message"
                    placeholder="哪一段有问题？也可以说明你的建议。"
                    value={draft.message}
                    onChange={(e) =>
                      setDraft({ ...draft, message: e.target.value })
                    }
                  />
                </label>
                <div className="mt-1 text-right text-xs text-(--color-muted)">
                  {draft.message.length} / 2000
                </div>
              </div>
              <label className="grid gap-1.5">
                联系邮箱（选填）
                <Input
                  type="email"
                  maxLength={160}
                  name="contact"
                  value={draft.contact}
                  onChange={(e) =>
                    setDraft({ ...draft, contact: e.target.value })
                  }
                />
              </label>
              <input
                name="website"
                hidden
                tabIndex={-1}
                autoComplete="off"
                value={draft.website}
                onChange={(e) =>
                  setDraft({ ...draft, website: e.target.value })
                }
              />
              <Button
                className="justify-self-start"
                variant="primary"
                type="submit"
                aria-busy={sending}
                disabled={sending}
              >
                {sending && (
                  <LoaderCircle className="size-4 motion-safe:animate-spin" />
                )}
                私下发送给作者
              </Button>
            </fieldset>
          </form>
          {!sending && <DialogClose render={<CloseButton />} />}
        </DialogContent>
      </Dialog>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={<Button size="icon" aria-label="分享文章" title="分享文章" />}
        >
          <Share2 className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent data-ui-overlay="" align="end">
          {nativeShare && (
            <DropdownMenuItem onClick={() => void share()}>
              系统分享
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => void copy()}>
            复制链接
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
