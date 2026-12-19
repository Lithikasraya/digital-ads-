"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const FRAME_DIR = "/media/frames/video-1797654179628_ec7f7466-jpg-frames";
const FRAME_COUNT = 20;
const TARGET_FPS = 12;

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

/**
 * Full-screen animated holographic ad-tech background.
 * Mounted once in RootLayout, fixed behind all content with pointer-events: none.
 * - Plays 20 JPG frames on <canvas> at ~12 fps in a ping-pong loop with cross-fading.
 * - Shows frame 001 immediately as a static poster while frames preload.
 * - Falls back to static poster on mobile (<768px) and prefers-reduced-motion.
 * - Pauses automatically when the tab is hidden.
 * - Shifts focal point on auth pages so the holographic hub stays visible on the left.
 */
export function BackgroundScene() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<HTMLImageElement[]>([]);
  const [canvasReady, setCanvasReady] = useState(false);

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname?.startsWith("/auth");

  // Ping-pong sequence: 0,1,...,19,18,...,1 (length 38, seamless loop)
  const sequence = useMemo(() => {
    const seq: number[] = [];
    for (let i = 0; i < FRAME_COUNT; i++) seq.push(i);
    for (let i = FRAME_COUNT - 2; i >= 1; i--) seq.push(i);
    return seq;
  }, []);

  // Shift focal X slightly left on auth pages so the hub appears framed to the left of the card
  // Note: CSS object-position shifts image relative to container; in drawCover, 0.5 centers,
  // and shifting slightly right (0.58) pushes the canvas content toward the left on wide screens.
  // We keep a subtle CSS transform shift on the wrapper for crisp hub framing on desktop auth.
  const focalX = 0.5;
  const focalY = 0.48;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    if (prefersReduced || isMobile) {
      return;
    }

    let cancelled = false;
    let loadedCount = 0;
    const images: HTMLImageElement[] = new Array(FRAME_COUNT);

    function markReady() {
      if (cancelled) return;
      if (loadedCount === FRAME_COUNT) {
        framesRef.current = images;
        setCanvasReady(true);
      }
    }

    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.decoding = "async";
      img.src = getFrameUrl(i);
      img.onload = () => {
        loadedCount++;
        markReady();
      };
      img.onerror = () => {
        loadedCount++;
        markReady();
      };
      images[i] = img;
    }

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!canvasReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const images = framesRef.current;
    const validFrames = images.filter((img) => img && img.complete && img.naturalWidth > 0);
    if (validFrames.length === 0) return;

    let rafId = 0;
    let paused = document.hidden;
    let lastTime = performance.now();
    let elapsedFrames = 0;
    const msPerFrame = 1000 / TARGET_FPS;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    resize();

    function render(now: number) {
      if (paused || !canvas || !ctx) {
        rafId = 0;
        return;
      }

      const delta = Math.min(now - lastTime, 120);
      lastTime = now;
      elapsedFrames += delta / msPerFrame;

      const seqLen = sequence.length;
      const exactPos = elapsedFrames % seqLen;
      const currSeqIdx = Math.floor(exactPos);
      const nextSeqIdx = (currSeqIdx + 1) % seqLen;
      const blend = exactPos - currSeqIdx;

      const currImg = images[sequence[currSeqIdx]];
      const nextImg = images[sequence[nextSeqIdx]];

      const cw = canvas.width;
      const ch = canvas.height;

      ctx.globalAlpha = 1;
      if (currImg && currImg.complete && currImg.naturalWidth > 0) {
        drawCover(ctx, currImg, cw, ch, focalX, focalY);
      }

      // Smooth cross-fade into the next ping-pong frame
      if (nextImg && nextImg.complete && nextImg.naturalWidth > 0 && blend > 0.01) {
        ctx.globalAlpha = blend;
        drawCover(ctx, nextImg, cw, ch, focalX, focalY);
        ctx.globalAlpha = 1;
      }

      rafId = window.requestAnimationFrame(render);
    }

    function handleVisibility() {
      paused = document.hidden;
      if (!paused && !rafId) {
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
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [canvasReady, focalX, focalY, sequence]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#050D1B]"
    >
      {/* Frame Layer with slow Ken Burns drift & auth hub offset */}
      <div
        className={
          isAuthPage
            ? "absolute inset-0 transition-transform duration-700 ease-out lg:-translate-x-[15%]"
            : "absolute inset-0 transition-transform duration-700 ease-out"
        }
      >
        <div className="animate-ken-burns absolute inset-0 h-full w-full">
          {/* Instant static poster (also serves mobile & prefers-reduced-motion) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getFrameUrl(0)}
            alt=""
            className="h-full w-full object-cover transition-opacity duration-700"
            style={{
              objectPosition: isAuthPage ? "42% 48%" : "50% 48%",
              opacity: canvasReady ? 0 : 1,
            }}
          />

          {/* Animated cross-fading ping-pong frame canvas */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full transition-opacity duration-700"
            style={{ opacity: canvasReady ? 1 : 0 }}
          />
        </div>
      </div>

      {/* Dark Navy Gradient Overlay (55-70% opacity for readability, deeper on dashboards) */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: isAuthPage
            ? "linear-gradient(105deg, rgba(5,13,27,0.34) 0%, rgba(5,13,27,0.52) 44%, rgba(5,13,27,0.82) 78%, rgba(5,13,27,0.92) 100%)"
            : "linear-gradient(180deg, rgba(5,13,27,0.68) 0%, rgba(5,13,27,0.64) 48%, rgba(5,13,27,0.78) 100%)",
        }}
      />

      {/* Vignette + subtle electric-blue atmospheric glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 45%, rgba(93,165,229,0.08) 0%, transparent 52%, rgba(3,8,18,0.82) 100%)",
        }}
      />

      {/* Faint architectural circuit dot grid */}
      <div className="studio-dot-grid absolute inset-0 opacity-25" />
    </div>
  );
}
