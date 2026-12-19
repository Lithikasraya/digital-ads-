"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

export function Switch({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-[#5DA5E5]/30 bg-[#0C1A30] transition-all data-[state=checked]:border-[#5DA5E5] data-[state=checked]:bg-[#4978B6] data-[state=checked]:shadow-[0_0_14px_-2px_rgba(93,165,229,0.7)] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className="pointer-events-none block h-4 w-4 translate-x-0.5 rounded-full bg-[#EEF3FB] shadow-sm transition-transform data-[state=checked]:translate-x-4"
      />
    </SwitchPrimitive.Root>
  );
}
