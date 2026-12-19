"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;

export function TabsList({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn(
        "inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#5DA5E5]/22 bg-[#061124]/65 p-1 backdrop-blur-md",
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all cursor-pointer hover:text-foreground data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#22395C] data-[state=active]:to-[#2D5588] data-[state=active]:text-[#EEF3FB] data-[state=active]:shadow-[0_0_16px_-6px_rgba(93,165,229,0.55)] data-[state=active]:ring-1 data-[state=active]:ring-[#5DA5E5]/40",
        className
      )}
      {...props}
    />
  );
}

export function TabsContent({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      className={cn("mt-4 focus-visible:outline-none", className)}
      {...props}
    />
  );
}
