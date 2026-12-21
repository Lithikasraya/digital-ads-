import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5DA5E5]/60 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "relative overflow-hidden bg-gradient-to-r from-[#4978B6] to-[#5DA5E5] text-white font-semibold shadow-[0_0_22px_-6px_rgba(93,165,229,0.55)] ring-1 ring-inset ring-white/20 hover:shadow-[0_0_34px_-4px_rgba(93,165,229,0.85)] hover:brightness-110 active:scale-[0.98] after:pointer-events-none after:absolute after:inset-0 after:-translate-x-full after:bg-gradient-to-r after:from-transparent after:via-white/25 after:to-transparent after:transition-transform after:duration-500 hover:after:translate-x-full",
        lime:
          "bg-gradient-to-r from-[#5DA5E5] to-[#8AC4FF] text-[#041022] font-semibold shadow-[0_0_22px_-6px_rgba(138,196,255,0.6)] ring-1 ring-inset ring-white/30 hover:brightness-105 active:scale-[0.98]",
        secondary:
          "border border-[#5DA5E5]/35 bg-[#0B1830]/75 text-[#E6EEF9] backdrop-blur-md hover:border-[#5DA5E5]/70 hover:bg-[#22395C]/75 hover:shadow-[0_0_22px_-8px_rgba(93,165,229,0.45)]",
        outline:
          "border border-[#5DA5E5]/30 bg-[#0B1830]/65 text-[#E6EEF9] backdrop-blur-md hover:border-[#5DA5E5]/70 hover:bg-[#132644]/85 hover:shadow-[0_0_22px_-8px_rgba(93,165,229,0.45)] active:scale-[0.98]",
        ghost: "text-[#CDD5E3] hover:bg-[#22395C]/55 hover:text-[#E6EEF9]",
        destructive:
          "border border-rose-400/35 bg-rose-950/75 text-rose-100 shadow-[0_0_20px_-8px_rgba(244,63,94,0.45)] hover:bg-rose-900/90 hover:border-rose-400/60 active:scale-[0.98]",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-10 rounded-xl px-5 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
