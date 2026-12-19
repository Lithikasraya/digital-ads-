import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5DA5E5]/60 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-[#2D6FB8] via-[#4978B6] to-[#5DA5E5] text-white font-semibold shadow-[0_8px_22px_-10px_rgba(93,165,229,0.65)] ring-1 ring-inset ring-white/20 hover:shadow-[0_12px_28px_-8px_rgba(93,165,229,0.85)] hover:brightness-110 active:scale-[0.98]",
        lime:
          "bg-gradient-to-r from-[#5DA5E5] to-[#8AC4FF] text-[#041022] font-semibold shadow-[0_8px_22px_-10px_rgba(138,196,255,0.65)] ring-1 ring-inset ring-white/30 hover:brightness-105 active:scale-[0.98]",
        secondary:
          "bg-[#22395C]/70 text-[#E8EEF8] border border-[#5DA5E5]/20 hover:bg-[#22395C] hover:border-[#5DA5E5]/40",
        outline:
          "border border-[#5DA5E5]/30 bg-[#0C1A30]/65 text-[#E8EEF8] shadow-2xs backdrop-blur-md hover:border-[#5DA5E5]/65 hover:bg-[#142644]/85 hover:shadow-[0_0_20px_-8px_rgba(93,165,229,0.45)] active:scale-[0.98]",
        ghost: "text-[#CDD5E3] hover:bg-[#22395C]/55 hover:text-white",
        destructive:
          "bg-rose-600/90 text-white shadow-sm ring-1 ring-inset ring-rose-300/20 hover:bg-rose-600 active:scale-[0.98]",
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
