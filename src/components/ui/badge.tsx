import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-tight transition-colors backdrop-blur-sm",
  {
    variants: {
      variant: {
        neutral:
          "bg-[#22395C]/65 text-[#CDD5E3] border border-[#5DA5E5]/22",
        indigo:
          "bg-[#5DA5E5]/18 text-[#8AC4FF] border border-[#5DA5E5]/35",
        lime:
          "bg-[#795ACE]/28 text-[#DFD5FF] font-semibold border border-[#795ACE]/50",
        amber:
          "bg-amber-950/60 text-amber-200 border border-amber-400/40",
        danger:
          "bg-rose-950/65 text-rose-200 border border-rose-400/40",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
