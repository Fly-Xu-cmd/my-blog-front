import type { ComponentProps } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "ghost" | "primary" | "link";
  size?: "default" | "icon" | "sm" | "lg";
};

export function Button({
  type = "button",
  size = "default",
  variant = "ghost",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn("ui-button shrink-0 gap-1.5 whitespace-nowrap", className)}
      {...props}
    />
  );
}

export function CloseButton(props: ComponentProps<"button">) {
  return (
    <Button
      size="icon"
      aria-label="关闭"
      className="absolute top-3 right-3"
      {...props}
    >
      <X className="size-5" />
    </Button>
  );
}
