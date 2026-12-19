"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Activity, ShieldCheck, Sparkles } from "lucide-react";

interface AuthHeroBlockProps {
  badgeText: string;
  lines: string[];
  description: string;
}

const CHIPS = [
  { label: "Live campaigns", icon: Activity },
  { label: "AI creatives", icon: Sparkles },
  { label: "Role-isolated access", icon: ShieldCheck },
];

export function AuthHeroBlock({
  badgeText,
  lines,
  description,
}: AuthHeroBlockProps) {
  const reduced = useReducedMotion();

  return (
    <div className="flex w-full max-w-[440px] flex-col items-start gap-5 text-left">
      {/* Top Pill */}
      <motion.div
        initial={reduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="inline-flex items-center gap-2 rounded-full border border-[#5DA5E5]/35 bg-[#050D1B]/65 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#CDD5E3] shadow-[0_0_24px_-10px_rgba(93,165,229,0.5)] backdrop-blur-md"
      >
        <span className="animate-neon-pulse h-1.5 w-1.5 rounded-full bg-[#5DA5E5]" />
        <span>{badgeText}</span>
      </motion.div>

      {/* Line-by-line revealing headline */}
      <h1 className="font-display text-3xl font-bold leading-[1.1] tracking-tight text-[#EEF3FB] drop-shadow-[0_4px_24px_rgba(3,8,18,0.85)] sm:text-4xl lg:text-[2.85rem]">
        {lines.map((line, i) => (
          <span key={line} className="block overflow-hidden pb-1">
            <motion.span
              className={
                i === lines.length - 1
                  ? "block bg-gradient-to-r from-[#8AC4FF] via-[#5DA5E5] to-[#A690FF] bg-clip-text text-transparent"
                  : "block"
              }
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: "100%" }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.48,
                delay: 0.08 + i * 0.09,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {line}
            </motion.span>
          </span>
        ))}
      </h1>

      {/* Compact description */}
      <motion.p
        initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-md text-sm leading-relaxed text-[#CDD5E3]/90 drop-shadow-[0_2px_12px_rgba(3,8,18,0.9)]"
      >
        {description}
      </motion.p>

      {/* 3 staggered glass chips (zero invented numbers) */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        {CHIPS.map((chip, idx) => {
          const Icon = chip.icon;
          return (
            <motion.div
              key={chip.label}
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: 0.34,
                delay: 0.42 + idx * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#5DA5E5]/32 bg-[#0A1932]/65 px-3 py-1.5 text-[11px] font-medium text-[#E6EEF9] shadow-[0_8px_20px_-10px_rgba(3,8,18,0.8)] backdrop-blur-md transition-colors hover:border-[#8AC4FF]/60 hover:bg-[#13284A]/75"
            >
              <Icon className="h-3.5 w-3.5 text-[#8AC4FF]" />
              <span>{chip.label}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
