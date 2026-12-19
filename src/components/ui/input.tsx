import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex h-9 w-full rounded-xl border border-[#5DA5E5]/25 bg-[#061124]/75 px-3.5 py-1.5 text-sm text-foreground shadow-2xs backdrop-blur-md placeholder:text-muted-foreground/70 focus-visible:border-[#5DA5E5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5DA5E5]/30 focus-visible:shadow-[0_0_18px_-6px_rgba(93,165,229,0.5)] disabled:cursor-not-allowed disabled:opacity-50 transition-all",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";
