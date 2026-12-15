"use client";
import type { ReactNode } from "react";
import { Toast } from "@base-ui/react/toast";
import { X } from "lucide-react";

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider limit={3}>
      {children}
      <Toaster />
    </Toast.Provider>
  );
}

export function useMessage() {
  const { add } = Toast.useToastManager();
  return {
    success: (title: string) => add({ title, type: "success" }),
    error: (title: string) => add({ title, type: "error", priority: "high" }),
  };
}

function Toaster() {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport
        aria-label="操作提示"
        className="fixed top-5 left-1/2 z-50 grid w-max max-w-[90vw] -translate-x-1/2 gap-2"
      >
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            toast={toast}
            className="ui-toast flex items-center gap-3 px-4 py-3 text-sm data-limited:hidden"
          >
            <Toast.Title
              className={
                toast.type === "error"
                  ? "text-(--color-error)"
                  : "text-(--color-success)"
              }
            />
            <Toast.Close aria-label="关闭提示">
              <X className="size-4" />
            </Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}
