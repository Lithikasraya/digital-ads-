import React from "react";
import { cn } from "@/lib/utils";

interface DataI2ILogoProps {
  collapsed?: boolean;
  className?: string;
}

export function DataI2ILogo({ collapsed = false, className }: DataI2ILogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#5DA5E5]/45 bg-gradient-to-br from-[#142B4F] via-[#0C1A30] to-[#050D1B] shadow-[0_0_22px_-6px_rgba(93,165,229,0.65)]">
        <svg
          width="24"
          height="24"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0"
          aria-label="DATAI2I logo"
        >
          <path
            d="M8 9.5H18C23.2467 9.5 27.5 13.7533 27.5 19C27.5 24.2467 23.2467 28.5 18 28.5H8V9.5Z"
            stroke="#CDD5E3"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="19" r="3" fill="#5DA5E5" />
          <path
            d="M18 19H23"
            stroke="#8AC4FF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="24" cy="11" r="1.6" fill="#795ACE" />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-base font-bold tracking-tight text-foreground">
            DATA<span className="bg-gradient-to-r from-[#5DA5E5] to-[#8AC4FF] bg-clip-text text-transparent">I2I</span>
          </span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Ad Intelligence OS
          </span>
        </div>
      )}
    </div>
  );
}
