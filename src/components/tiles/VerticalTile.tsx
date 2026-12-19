"use client";

import React, { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";

export const TILE_STAGGER_CONTAINER = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.03,
    },
  },
};

export const TILE_STAGGER_ITEM = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export const LIVING_SPRING = {
  type: "spring" as const,
  stiffness: 290,
  damping: 28,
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
  backgroundImage,
  interactive = true,
  ariaLabel,
}: VerticalTileProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 24 });
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 24 });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!interactive || reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawRotateX.set(Number((-py * 6).toFixed(2)));
    rawRotateY.set(Number((px * 6).toFixed(2)));
  }

  function handleMouseLeave() {
    rawRotateX.set(0);
    rawRotateY.set(0);
  }

  const accentBorder =
    accent === "lime"
      ? "hover:border-[#8AC4FF]/80 border-[#5DA5E5]/45"
      : accent === "amber"
      ? "hover:border-amber-400/75 border-amber-400/35"
      : accent === "indigo"
      ? "hover:border-[#5DA5E5]/75 border-[#5DA5E5]/28"
      : "hover:border-[#5DA5E5]/45 border-[#5DA5E5]/20";

  const accentGlow =
    accent === "lime"
      ? "from-[#5DA5E5]/24 via-[#795ACE]/10 to-transparent"
      : accent === "amber"
      ? "from-amber-400/18 via-transparent to-transparent"
      : "from-[#5DA5E5]/20 via-[#22395C]/18 to-transparent";

  return (
    <motion.div
      ref={cardRef}
      layoutId={layoutId}
      layout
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
              transformPerspective: 900,
              rotateX,
              rotateY,
            }
          : undefined
      }
      className={cn(
        "group relative flex aspect-[5/6] w-full flex-col justify-between overflow-hidden rounded-3xl border bg-[#0C1A30]/76 p-4 shadow-[0_14px_38px_-14px_rgba(3,8,18,0.82),inset_0_1px_0_rgba(205,213,227,0.12)] backdrop-blur-2xl transition-all duration-300 select-none hover:bg-[#112442]/82 hover:shadow-[0_22px_48px_-14px_rgba(3,8,18,0.9),0_0_30px_-10px_rgba(93,165,229,0.42)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5DA5E5]",
        interactive && onClick && "cursor-pointer",
        accentBorder,
        className
      )}
    >
      {/* Top optical specular highlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-8 top-0 z-10 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent dark:via-white/20"
      />
      {/* Optional atmospheric studio artwork layer */}
      {backgroundImage && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={backgroundImage}
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition-all duration-500 group-hover:scale-105 group-hover:opacity-55 dark:opacity-45 dark:group-hover:opacity-65"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface via-surface/80 to-surface/25 dark:from-[#050D1B] dark:via-[#050D1B]/78 dark:to-[#050D1B]/25"
          />
        </>
      )}

      {/* Subtle ambient radial gradient inside the portrait glass frame */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-b opacity-65 transition-opacity duration-300 group-hover:opacity-100",
          accentGlow
        )}
      />

      {/* Top corner indicator */}
      <div className="relative z-10 flex min-h-6 items-center justify-end">
        {topRight}
      </div>

      {/* Upper / Central Icon Showcase */}
      <div className="relative z-10 flex flex-1 items-center justify-center py-2">
        {visual}
      </div>

      {/* Lower Title & Minimal Footer */}
      <div className="relative z-10 space-y-1.5 border-t border-border/50 pt-2.5">
        {footer}
      </div>
    </motion.div>
  );
}

