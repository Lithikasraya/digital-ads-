"use client";

import React, { useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface GlowCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Enables pointer-following neon-blue radial glow inside the card */
  spotlight?: boolean;
  /** Disable hover lift on static containers */
  staticSurface?: boolean;
}

/**
 * Reusable Digital Ads dark-glass card with neon-blue resting glow,
 * top-edge highlight hairline, hover lift (-4px), and optional spotlight.
 */
export function GlowCard({
  spotlight = true,
  staticSurface = false,
  className,
  children,
  onMouseMove,
  onMouseLeave,
  ...props
}: GlowCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    onMouseMove?.(e);
    if (!spotlight || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }

  function handleLeave(e: React.MouseEvent<HTMLDivElement>) {
    onMouseLeave?.(e);
    if (spotlight) setPos(null);
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={cn(
        "glow-card overflow-hidden",
        staticSurface && "hover:!transform-none",
        className
      )}
      {...props}
    >
      {spotlight && pos && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, rgba(93,165,229,0.16), transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
