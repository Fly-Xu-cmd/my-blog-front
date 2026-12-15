"use client";
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { cn } from "@/lib/utils";

import { Check, ChevronDown, X } from "lucide-react";
import { Input } from "./input";

const Combobox = ComboboxPrimitive.Root;

function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  ...props
}: ComboboxPrimitive.Popup.Props & { className?: string } & Pick<
    ComboboxPrimitive.Positioner.Props,
    "side" | "align" | "sideOffset" | "alignOffset" | "anchor"
  >) {
  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        className="isolate z-50"
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          data-ui-overlay=""
          className={cn("ui-popup w-(--anchor-width) p-1", className)}
          {...props}
        />
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

function ComboboxList({
  className,
  ...props
}: ComboboxPrimitive.List.Props & { className?: string }) {
  return (
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn(
        "max-h-[min(15rem,var(--available-height))] overflow-y-auto overscroll-contain",
        className,
      )}
      {...props}
    />
  );
}

function ComboboxItem({
  className,
  children,
  ...props
}: ComboboxPrimitive.Item.Props & { className?: string }) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn("ui-option relative pr-8", className)}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ItemIndicator
        render={
          <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center" />
        }
      >
        <Check size={15} />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  );
}

function ComboboxEmpty({
  className,
  ...props
}: ComboboxPrimitive.Empty.Props & { className?: string }) {
  return (
    <ComboboxPrimitive.Empty
      data-slot="combobox-empty"
      className={cn(
        "px-2 py-1 text-sm text-(--color-muted) empty:hidden",
        className,
      )}
      {...props}
    />
  );
}

export function ComboboxInput({
  label,
  ...props
}: ComboboxPrimitive.Input.Props & { label: string }) {
  return (
    <div className="relative">
      <ComboboxPrimitive.Input
        aria-label={label}
        render={<Input className="pr-14" />}
        {...props}
      />
      <ComboboxPrimitive.Clear
        data-slot="combobox-clear"
        className="absolute right-7 top-0 flex h-full w-6 items-center justify-center"
        aria-label={"清除" + label}
      >
        <X size={14} />
      </ComboboxPrimitive.Clear>
      <ComboboxPrimitive.Trigger
        data-slot="combobox-trigger"
        className="absolute top-0 right-0 flex h-full w-7 items-center"
        aria-label={"展开" + label}
      >
        <ChevronDown size={16} />
      </ComboboxPrimitive.Trigger>
    </div>
  );
}

export { Combobox, ComboboxContent, ComboboxList, ComboboxItem, ComboboxEmpty };
