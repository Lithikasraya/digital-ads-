import * as React from "react";
import { cn } from "@/lib/utils";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-9 w-full rounded-xl border border-[#5DA5E5]/25 bg-[#061124]/85 px-3 py-1.5 text-sm text-foreground shadow-2xs backdrop-blur-md focus-visible:border-[#5DA5E5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5DA5E5]/30 disabled:cursor-not-allowed disabled:opacity-50 transition-all",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
