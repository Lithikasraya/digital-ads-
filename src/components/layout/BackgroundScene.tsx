"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

// Tune frame playback speed here (frames per second)
const TARGET_FPS = 6;
const FRAME_DIR = "/media/frames/video-1797654179628_ec7f7466-jpg-frames";
const FRAME_COUNT = 20;

function getFrameUrl(index: number): string {
  const num = String(index + 1).padStart(3, "0");
  return `${FRAME_DIR}/ezgif-frame-${num}.jpg`;
}

/**
 * Draw an image onto a canvas using object-fit: cover math with custom focal point.
 */
function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  posX: number,
  posY: number
) {
  const imgW = img.naturalWidth || 1280;
  const imgH = img.naturalHeight || 734;
  const canvasRatio = canvasW / canvasH;
  const imgRatio = imgW / imgH;

  let drawW = canvasW;
  let drawH = canvasH;
  if (canvasRatio > imgRatio) {
    drawH = canvasW / imgRatio;
  } else {
    drawW = canvasH * imgRatio;
  }

  const offsetX = (canvasW - drawW) * posX;
  const offsetY = (canvasH - drawH) * posY;
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function isAuthRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname.startsWith("/auth")
  );
}

/**
 * Background layer mounted once in RootLayout at fixed inset-0 z-0 pointer-events-none.
 * - On AUTH pages (/login, /signup, /auth/*): plays the 20 JPG frames on <canvas>
 *   in a calm ping-pong loop with smooth cross-fades (~6 fps, steady framing).
 *   Mobile (<768px) and prefers-reduced-motion show the static poster only.
 * - On ALL OTHER pages: does NOT preload or play frames — renders a static deep-navy
 *   glow background with radial neon-blue corner blooms and a faint dot grid.
 */
export function BackgroundScene() {
  const pathname = usePathname();
  const isAuth = isAuthRoute(pathname);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<HTMLImageElement[]>([]);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [animationReady, setAnimationReady] = useState(false);

  // Ping-pong sequence: 0,1,...,19,18,...,1 (seamless, no jump)
  const sequence = useMemo(() => {
    const seq: number[] = [];
    for (let i = 0; i < FRAME_COUNT; i++) seq.push(i);
    for (let i = FRAME_COUNT - 2; i >= 1; i--) seq.push(i);
    return seq;
  }, []);

  const focalX = 0.5;
  const focalY = 0.48;

  // Preload frames ONLY on auth pages (desktop + motion allowed)
  useEffect(() => {
    if (!isAuth || typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    if (prefersReduced || isMobile) return;

    let cancelled = false;
    let settledCount = 0;
    const images: HTMLImageElement[] = new Array(FRAME_COUNT);
    framesRef.current = images;

    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (cancelled) return;
        settledCount++;
        if (i === 0) setHasFirstFrame(true);
        if (settledCount >= 2) setAnimationReady(true);
      };
      img.onerror = () => {
        if (cancelled) return;
        settledCount++;
        if (settledCount === FRAME_COUNT) setAnimationReady(true);
      };
      img.src = getFrameUrl(i);
      images[i] = img;
    }

    return () => {
      cancelled = true;
    };
  }, [isAuth]);

  // Drive DPR-aware canvas draw & calm ping-pong loop ONLY on auth pages
  useEffect(() => {
    if (!isAuth || (!hasFirstFrame && !animationReady)) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    if (prefersReduced || isMobile) return;

    let disposed = false;
    let rafId = 0;
    let paused = document.hidden;
    let lastTime = performance.now();
    let elapsedFrames = 0;
    const msPerFrame = 1000 / TARGET_FPS;

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const first = framesRef.current[0];
      if (first && first.complete && first.naturalWidth > 0) {
        ctx.globalAlpha = 1;
        drawCover(ctx, first, canvas.width, canvas.height, focalX, focalY);
      }
    }

    resize();

    function findClosestLoaded(idx: number): HTMLImageElement | null {
      const imgs = framesRef.current;
      const direct = imgs[idx];
      if (direct && direct.complete && direct.naturalWidth > 0) return direct;
      for (let d = 1; d < FRAME_COUNT; d++) {
        const prev = imgs[idx - d];
        if (prev && prev.complete && prev.naturalWidth > 0) return prev;
        const next = imgs[idx + d];
        if (next && next.complete && next.naturalWidth > 0) return next;
      }
      return null;
    }

    function render(now: number) {
      if (disposed || paused || !canvas || !ctx) {
        rafId = 0;
        return;
      }

      const delta = Math.min(now - lastTime, 120);
      lastTime = now;

      const cw = canvas.width;
      const ch = canvas.height;
      const loadedCount = framesRef.current.filter(
        (img) => img && img.complete && img.naturalWidth > 0
      ).length;

      if (loadedCount >= 2) {
        elapsedFrames += delta / msPerFrame;
        const seqLen = sequence.length;
        const exactPos = elapsedFrames % seqLen;
        const currSeqIdx = Math.floor(exactPos);
        const nextSeqIdx = (currSeqIdx + 1) % seqLen;
        const blend = exactPos - currSeqIdx;

        const currImg = findClosestLoaded(sequence[currSeqIdx]);
        const nextImg = findClosestLoaded(sequence[nextSeqIdx]);

        ctx.globalAlpha = 1;
        if (currImg) {
          drawCover(ctx, currImg, cw, ch, focalX, focalY);
        }
        if (nextImg && nextImg !== currImg && blend > 0.01) {
          ctx.globalAlpha = blend;
          drawCover(ctx, nextImg, cw, ch, focalX, focalY);
          ctx.globalAlpha = 1;
        }
      } else {
        const first = framesRef.current[0];
        if (first && first.complete && first.naturalWidth > 0) {
          ctx.globalAlpha = 1;
          drawCover(ctx, first, cw, ch, focalX, focalY);
        }
      }

      rafId = window.requestAnimationFrame(render);
    }

    function handleVisibility() {
      paused = document.hidden;
      if (!paused && !disposed && !rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(render);
      } else if (paused && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", handleVisibility);

    if (!paused) {
      rafId = window.requestAnimationFrame(render);
    }

    return () => {
      disposed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isAuth, hasFirstFrame, animationReady, focalX, focalY, sequence]);

  // Non-auth pages: pure static deep-navy glow background (zero animation, zero frame loads)
  if (!isAuth) {
    return (
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050D1B]"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 42% at 12% 8%, rgba(73,120,182,0.22) 0%, transparent 70%), radial-gradient(ellipse 52% 45% at 88% 92%, rgba(93,165,229,0.16) 0%, transparent 72%), radial-gradient(ellipse 46% 32% at 50% 0%, rgba(93,165,229,0.12) 0%, transparent 65%), radial-gradient(ellipse 36% 28% at 82% 20%, rgba(121,90,206,0.08) 0%, transparent 70%)",
          }}
        />
        <div className="studio-dot-grid absolute inset-0 opacity-20" />
      </div>
    );
  }

  // Auth pages: calm, bright, steady animated holographic hub shifted left of the card
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050D1B]"
    >
      {/* Steady frame layer — centered in the visible left area beside the right card */}
      <div className="absolute inset-0 lg:-translate-x-[12%]">
        {/* Static poster (also used on mobile <768px & prefers-reduced-motion) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={getFrameUrl(0)}
          alt=""
          className="h-full w-full object-cover transition-opacity duration-500"
          style={{
            objectPosition: "50% 48%",
            opacity: animationReady ? 0 : 1,
          }}
        />

        {/* Calm cross-fading ping-pong frame canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full transition-opacity duration-500"
          style={{ opacity: animationReady || hasFirstFrame ? 1 : 0 }}
        />
      </div>

      {/* Light navy gradient overlay (0.15 -> 0.35 over hub, slightly darker behind right card) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(100deg, rgba(5,13,27,0.15) 0%, rgba(5,13,27,0.22) 48%, rgba(5,13,27,0.35) 68%, rgba(5,13,27,0.68) 100%)",
        }}
      />

      {/* Gentle edge vignette so hub remains vivid & sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 38% 48%, transparent 38%, rgba(5,13,27,0.42) 82%, rgba(3,8,18,0.72) 100%)",
        }}
      />
    </div>
  );
}
