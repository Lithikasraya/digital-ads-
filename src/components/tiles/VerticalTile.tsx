"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { HolographicOrbit } from "@/components/ui/holographic-orbit";
import { cn } from "@/lib/utils";

export const TILE_STAGGER_CONTAINER = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.04,
    },
  },
};

export const TILE_STAGGER_ITEM = {
  hidden: { opacity: 0, y: 18, scale: 0.94 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export const LIVING_SPRING = {
  type: "spring" as const,
  stiffness: 290,
  damping: 26,
  mass: 0.9,
};

interface VerticalTileProps {
  layoutId?: string;
  onClick?: () => void;
  className?: string;
  accent?: "indigo" | "lime" | "amber" | "neutral";
  topRight?: React.ReactNode;
  visual: React.ReactNode;
  footer: React.ReactNode;
  /** Ignored legacy prop — replaced by pure CSS/SVG holographic orbit rings */
  backgroundImage?: string | null;
  interactive?: boolean;
  ariaLabel?: string;
}

export function VerticalTile({
  layoutId,
  onClick,
  className,
  accent = "indigo",
  topRight,
  visual,
  footer,
  interactive = true,
  ariaLabel,
}: VerticalTileProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [inView, setInView] = useState(true);
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 24 });
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 24 });

  useEffect(() => {
    const el = cardRef.current;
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

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!interactive || reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width - 0.5;
    const py = y / rect.height - 0.5;
    rawRotateX.set(Number((-py * 6).toFixed(2)));
    rawRotateY.set(Number((px * 6).toFixed(2)));
    setSpot({ x, y });
  }

  function handleMouseLeave() {
    rawRotateX.set(0);
    rawRotateY.set(0);
    setSpot(null);
  }

  const accentBorder =
    accent === "lime"
      ? "hover:border-[#8AC4FF]/80 border-[#5DA5E5]/40"
      : accent === "amber"
      ? "hover:border-amber-400/75 border-amber-400/35"
      : accent === "indigo"
      ? "hover:border-[#5DA5E5]/75 border-[#5DA5E5]/28"
      : "hover:border-[#5DA5E5]/45 border-[#5DA5E5]/22";

  return (
    <motion.div
      ref={cardRef}
      layoutId={layoutId}
      layout
      data-paused={!inView || Boolean(reducedMotion) ? "true" : "false"}
      onClick={onClick}
      onKeyDown={(e) => {
        if (interactive && onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      tabIndex={interactive && onClick ? 0 : undefined}
      role={interactive && onClick ? "button" : undefined}
      aria-label={ariaLabel}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={interactive && !reducedMotion ? { y: -4 } : undefined}
      whileTap={interactive && !reducedMotion ? { scale: 0.985 } : undefined}
      transition={LIVING_SPRING}
      style={
        interactive && !reducedMotion
          ? {
              transformPerspective: 1000,
              rotateX,
              rotateY,
            }
          : undefined
      }
      className={cn(
        "glow-card glow-card-animated holo-tile group relative flex aspect-[5/6] w-full flex-col justify-between overflow-hidden rounded-3xl p-4 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5DA5E5]",
        interactive && onClick && "cursor-pointer",
        accentBorder,
        className
      )}
    >
      {/* Pure CSS/SVG 3D Holographic Orbit Rings, Floor & Particles (replaces building images) */}
      <HolographicOrbit paused={!inView || Boolean(reducedMotion)} accent={accent} />

      {/* Pointer-following neon light spot */}
      {spot && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background: `radial-gradient(240px circle at ${spot.x}px ${spot.y}px, rgba(93,165,229,0.2), transparent 70%)`,
          }}
        />
      )}

      {/* Top corner badge */}
      <div className="relative z-10 flex min-h-6 items-center justify-end">
        {topRight}
      </div>

      {/* Central icon inside floating 3D glass tile */}
      <div className="holo-icon-float relative z-10 flex flex-1 items-center justify-center py-2">
        {visual}
      </div>

      {/* Lower title & minimal footer */}
      <div className="relative z-10 space-y-1.5 border-t border-[#5DA5E5]/20 pt-2.5">
        {footer}
      </div>
    </motion.div>
  );
}
