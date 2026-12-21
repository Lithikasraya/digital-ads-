"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface HolographicOrbitProps {
  /** Pauses orbit and particle animations when off-screen */
  paused?: boolean;
  /** Subtle accent variant (keeps palette strictly navy / neon blue / silver / rare purple) */
  accent?: "indigo" | "lime" | "amber" | "neutral";
  className?: string;
}

const PARTICLES = [
  { left: "14%", top: "24%", delay: "0s", dur: "4.6s", size: 2 },
  { left: "84%", top: "20%", delay: "0.9s", dur: "5.2s", size: 2.5 },
  { left: "22%", top: "68%", delay: "1.6s", dur: "4.9s", size: 2 },
  { left: "78%", top: "64%", delay: "0.4s", dur: "5.8s", size: 2 },
  { left: "48%", top: "14%", delay: "2.1s", dur: "4.4s", size: 1.5 },
  { left: "66%", top: "36%", delay: "1.3s", dur: "5.1s", size: 1.5 },
  { left: "32%", top: "40%", delay: "2.5s", dur: "4.8s", size: 2 },
  { left: "12%", top: "52%", delay: "1.8s", dur: "5.5s", size: 1.5 },
  { left: "88%", top: "48%", delay: "0.7s", dur: "4.7s", size: 1.5 },
  { left: "58%", top: "74%", delay: "2.8s", dur: "5.3s", size: 2 },
];

/**
 * Pure CSS/SVG holographic orbit rings, perspective floor, faint circuit grid,
 * and 10 light particles matching the Login hub aesthetic. Zero external images.
 */
export function HolographicOrbit({
  paused = false,
  accent = "indigo",
  className,
}: HolographicOrbitProps) {
  const ringColor =
    accent === "amber"
      ? "rgba(251, 191, 36, 0.55)"
      : accent === "lime"
      ? "rgba(138, 196, 255, 0.72)"
      : "rgba(93, 165, 229, 0.62)";

  const secondaryColor =
    accent === "amber"
      ? "rgba(251, 191, 36, 0.28)"
      : accent === "lime"
      ? "rgba(121, 90, 206, 0.45)"
      : "rgba(73, 120, 182, 0.42)";

  const playState = paused ? "paused" : "running";

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className
      )}
      style={{ ["--orbit-play" as string]: playState }}
    >
      {/* Faint circuit-line backdrop */}
      <svg
        viewBox="0 0 260 300"
        fill="none"
        className="absolute inset-0 h-full w-full opacity-[0.18]"
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M0 78 H48 L66 96 H102 M260 72 H214 L196 90 H164 M0 202 H54 L76 180 H98 M260 214 H204 L182 192 H158"
          stroke={ringColor}
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle cx="48" cy="78" r="2.2" fill={ringColor} />
        <circle cx="214" cy="72" r="2.2" fill={ringColor} />
        <circle cx="54" cy="202" r="2.2" fill={secondaryColor} />
        <circle cx="204" cy="214" r="2.2" fill={secondaryColor} />
      </svg>

      {/* Soft ambient core glow behind the icon */}
      <div
        className="absolute left-1/2 top-[46%] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
        style={{
          background:
            accent === "amber"
              ? "radial-gradient(circle, rgba(251,191,36,0.22) 0%, transparent 70%)"
              : "radial-gradient(circle, rgba(93,165,229,0.26) 0%, rgba(121,90,206,0.08) 48%, transparent 74%)",
        }}
      />

      {/* Holographic perspective floor ellipse & concentric rings */}
      <div className="holo-floor absolute left-1/2 top-[68%] h-14 w-44 -translate-x-1/2 -translate-y-1/2">
        <div
          className="h-full w-full rounded-full border"
          style={{
            borderColor: ringColor,
            background:
              "radial-gradient(ellipse at center, rgba(93,165,229,0.24) 0%, rgba(73,120,182,0.08) 52%, transparent 76%)",
            boxShadow: "0 0 28px rgba(93,165,229,0.3)",
          }}
        />
        <div
          className="absolute inset-2.5 rounded-full border"
          style={{ borderColor: secondaryColor }}
        />
        <div
          className="absolute inset-5 rounded-full border border-dashed"
          style={{ borderColor: ringColor, opacity: 0.55 }}
        />
      </div>

      {/* 3 concentric rotating orbit rings with traveling glow dots */}
      <div className="absolute left-1/2 top-[45%] flex h-44 w-44 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
        {/* Outer Ring */}
        <div
          className="holo-ring holo-ring-outer absolute inset-0 rounded-full border"
          style={{ borderColor: secondaryColor }}
        >
          <span
            className="absolute -top-[3px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full"
            style={{
              backgroundColor: "#8AC4FF",
              boxShadow: "0 0 10px 2px rgba(138,196,255,0.85)",
            }}
          />
          <span
            className="absolute -bottom-[2px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full"
            style={{
              backgroundColor: accent === "lime" ? "#795ACE" : "#5DA5E5",
              boxShadow: "0 0 8px 1px rgba(93,165,229,0.7)",
            }}
          />
        </div>

        {/* Middle Dashed Ring */}
        <div
          className="holo-ring holo-ring-mid absolute inset-4 rounded-full border border-dashed"
          style={{ borderColor: ringColor, opacity: 0.65 }}
        >
          <span
            className="absolute left-0 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              backgroundColor: "#CDD5E3",
              boxShadow: "0 0 10px 2px rgba(205,213,227,0.8)",
            }}
          />
        </div>

        {/* Inner Gradient Ring */}
        <div
          className="holo-ring holo-ring-inner absolute inset-8 rounded-full border"
          style={{ borderColor: ringColor, opacity: 0.5 }}
        >
          <span
            className="absolute right-0 top-1/2 h-1 w-1 translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              backgroundColor: "#8AC4FF",
              boxShadow: "0 0 8px 2px rgba(93,165,229,0.85)",
            }}
          />
        </div>
      </div>

      {/* 10 lightweight floating light particles (transform + opacity only) */}
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="holo-particle absolute rounded-full bg-[#8AC4FF]"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: p.delay,
            animationDuration: p.dur,
            boxShadow: "0 0 6px rgba(93,165,229,0.85)",
          }}
        />
      ))}
    </div>
  );
}
