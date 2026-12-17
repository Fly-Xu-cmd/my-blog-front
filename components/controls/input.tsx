"use client";
import { useRef, type ComponentProps, type RefObject } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn("ui-input w-full min-w-0", className)}
      {...props}
    />
  );
}

export function SearchInput({
  className,
  onClear,
  ref,
  ...props
}: Omit<ComponentProps<"input">, "ref" | "value"> & {
  value: string;
  onClear: () => void;
  ref?: RefObject<HTMLInputElement | null>;
}) {
  const localRef = useRef<HTMLInputElement>(null);
  const input = ref ?? localRef;
  return (
    <div className={cn("ui-search flex items-center gap-2", className)}>
      <Search aria-hidden="true" className="size-4 shrink-0" />
      <Input {...props} ref={input} />
      {props.value && (
        <Button
          size="icon"
          className="size-7"
          aria-label="清空搜索"
          onClick={() => {
            input.current?.focus();
            onClear();
          }}
        >
          <X className="size-4" />
        </Button>
      )}
    </div>
  );
}
