import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex min-h-11 w-full min-w-0 rounded-lg border border-white/12 bg-black/20 px-3 py-2 text-base text-white shadow-inner shadow-black/10 transition-[border-color,box-shadow,background-color] duration-150 outline-none placeholder:text-zinc-600 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:border-rose-300/60 focus-visible:bg-black/30 focus-visible:ring-2 focus-visible:ring-rose-300/20",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
