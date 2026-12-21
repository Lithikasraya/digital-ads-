"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface GlowCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Enables pointer-following neon-blue radial spotlight inside the card */
  spotlight?: boolean;
  /** Enables subtle 3D cursor tilt (max ~5deg, perspective 1000px) */
  tilt?: boolean;
  /** Shows animated conic-gradient edge sweep around the card border */
  animatedBorder?: boolean;
  /** Disable hover lift on static containers */
  staticSurface?: boolean;
}

/**
 * Reusable Digital Ads dark-glass card:
 * - Resting: 1px neon border rgba(93,165,229,0.28), outer glow 0 0 28px rgba(73,120,182,0.22)
 * - Animated border sweep (pauses off-screen via IntersectionObserver)
 * - Hover: stronger glow (0 0 48px rgba(93,165,229,0.45)), lift, cursor spotlight & optional 3D tilt
 */
export function GlowCard({
  spotlight = true,
  tilt = true,
  animatedBorder = true,
  staticSurface = false,
  className,
  children,
  onMouseMove,
  onMouseLeave,
  style,
  ...props
}: GlowCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [rot, setRot] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting);
      },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    onMouseMove?.(e);
    if (!ref.current) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (spotlight) setPos({ x, y });
    if (tilt && !staticSurface) {
      const px = x / rect.width - 0.5;
      const py = y / rect.height - 0.5;
      setRot({
        x: Number((-py * 6).toFixed(2)),
        y: Number((px * 6).toFixed(2)),
      });
    }
  }

  function handleLeave(e: React.MouseEvent<HTMLDivElement>) {
    onMouseLeave?.(e);
    if (spotlight) setPos(null);
    if (tilt) setRot({ x: 0, y: 0 });
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      data-paused={!inView ? "true" : "false"}
      style={{
        ...style,
        ...(tilt && !staticSurface && (rot.x !== 0 || rot.y !== 0)
          ? {
              transform: `perspective(1000px) rotateX(${rot.x}deg) rotateY(${rot.y}deg) translateY(-4px)`,
            }
          : undefined),
      }}
      className={cn(
        "glow-card overflow-hidden",
        animatedBorder && "glow-card-animated",
        staticSurface && "hover:!transform-none",
        className
      )}
      {...props}
    >
      {spotlight && pos && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, rgba(93,165,229,0.2), transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
