"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

// Tune frame playback speed here (frames per second)
const TARGET_FPS = 8;
const FRAME_DIR = "/media/frames/video-1797654179628_ec7f7466-jpg-frames";
const FRAME_COUNT = 20;

function getFrameUrl(index: number): string {
  const num = String(index + 1).padStart(3, "0");
  return `${FRAME_DIR}/ezgif-frame-${num}.jpg`;
}

type DrawableFrame = ImageBitmap | HTMLImageElement;

function getFrameSize(frame: DrawableFrame): { w: number; h: number } {
  if ("naturalWidth" in frame) {
    return { w: frame.naturalWidth || 1280, h: frame.naturalHeight || 734 };
  }
  return { w: frame.width || 1280, h: frame.height || 734 };
}

/**
 * Draw ONE sharp frame using cover logic without unnecessary overscaling.
 */
function drawSharpCover(
  ctx: CanvasRenderingContext2D,
  frame: DrawableFrame,
  canvasW: number,
  canvasH: number,
  posX: number,
  posY: number
) {
  const { w: imgW, h: imgH } = getFrameSize(frame);
  const scale = Math.max(canvasW / imgW, canvasH / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const offsetX = (canvasW - drawW) * posX;
  const offsetY = (canvasH - drawH) * posY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.globalAlpha = 1;
  ctx.drawImage(frame, offsetX, offsetY, drawW, drawH);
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
 * - On AUTH pages (/login, /signup, /auth/*): draws crisp single frames (no cross-fade
 *   ghosting) at TARGET_FPS in a ping-pong loop, decoded via createImageBitmap / img.decode().
 *   Source frames are 1280x734 JPGs (no higher-res MP4/WebM exists in public/media).
 * - On mobile (<768px) and prefers-reduced-motion: static poster only.
 * - On ALL OTHER pages: static deep-navy background with corner radial glows and dot grid.
 */
export function BackgroundScene() {
  const pathname = usePathname();
  const isAuth = isAuthRoute(pathname);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<Array<DrawableFrame | null>>(
    new Array(FRAME_COUNT).fill(null)
  );
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [readyCount, setReadyCount] = useState(0);

  // Seamless ping-pong sequence: 0..19..1
  const sequence = useMemo(() => {
    const seq: number[] = [];
    for (let i = 0; i < FRAME_COUNT; i++) seq.push(i);
    for (let i = FRAME_COUNT - 2; i >= 1; i--) seq.push(i);
    return seq;
  }, []);

  const focalX = 0.5;
  const focalY = 0.48;

  // Preload & decode frames ONLY on auth pages (desktop + motion enabled)
  useEffect(() => {
    if (!isAuth || typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    if (prefersReduced || isMobile) return;

    let cancelled = false;
    const bitmapsToClose: ImageBitmap[] = [];
    const slotArray: Array<DrawableFrame | null> = new Array(FRAME_COUNT).fill(null);
    framesRef.current = slotArray;

    async function loadFrame(index: number) {
      const url = getFrameUrl(index);
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      try {
        await img.decode();
        if (cancelled) return;

        let decoded: DrawableFrame = img;
        if (typeof window.createImageBitmap === "function") {
          try {
            const bmp = await window.createImageBitmap(img);
            if (cancelled) {
              bmp.close();
              return;
            }
            bitmapsToClose.push(bmp);
            decoded = bmp;
          } catch {
            decoded = img;
          }
        }

        slotArray[index] = decoded;
        if (index === 0) setHasFirstFrame(true);
        setReadyCount((c) => c + 1);
      } catch {
        // Ignore single frame decode failure gracefully
      }
    }

    for (let i = 0; i < FRAME_COUNT; i++) {
      void loadFrame(i);
    }

    return () => {
      cancelled = true;
      for (const bmp of bitmapsToClose) {
        try {
          bmp.close();
        } catch {
          // Ignore already closed bitmap
        }
      }
    };
  }, [isAuth]);

  // Crisp single-frame ping-pong loop (NO cross-fade alpha blending)
  useEffect(() => {
    if (!isAuth || (!hasFirstFrame && readyCount === 0)) return;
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
    let lastStepTime = performance.now();
    let seqIdx = 0;
    const msPerFrame = 1000 / TARGET_FPS;

    function findClosestLoaded(idx: number): DrawableFrame | null {
      const imgs = framesRef.current;
      if (imgs[idx]) return imgs[idx];
      for (let d = 1; d < FRAME_COUNT; d++) {
        if (imgs[idx - d]) return imgs[idx - d];
        if (imgs[idx + d]) return imgs[idx + d];
      }
      return null;
    }

    function paintCurrent() {
      if (!canvas || !ctx) return;
      const frame = findClosestLoaded(sequence[seqIdx]);
      if (!frame) return;
      drawSharpCover(ctx, frame, canvas.width, canvas.height, focalX, focalY);
    }

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      paintCurrent();
    }

    resize();

    function render(now: number) {
      if (disposed || paused || !canvas || !ctx) {
        rafId = 0;
        return;
      }

      if (now - lastStepTime >= msPerFrame) {
        lastStepTime = now - ((now - lastStepTime) % msPerFrame);
        seqIdx = (seqIdx + 1) % sequence.length;
        paintCurrent();
      }

      rafId = window.requestAnimationFrame(render);
    }

    function handleVisibility() {
      paused = document.hidden;
      if (!paused && !disposed && !rafId) {
        lastStepTime = performance.now();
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
  }, [isAuth, hasFirstFrame, readyCount, focalX, focalY, sequence]);

  // Non-auth inner pages: pure static deep-navy glow background (no animation, no frame loads)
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

  // Auth pages: crisp single-frame canvas + mild SVG unsharp mask + subtle film grain
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050D1B]"
    >
      {/* Hidden SVG unsharp-mask sharpen filter (mild, zero blur) */}
      <svg className="absolute h-0 w-0" aria-hidden focusable="false">
        <defs>
          <filter id="da-unsharp" colorInterpolationFilters="sRGB">
            <feConvolveMatrix
              order="3"
              preserveAlpha="true"
              kernelMatrix="0 -0.22 0 -0.22 1.88 -0.22 0 -0.22 0"
            />
          </filter>
        </defs>
      </svg>

      {/* Steady hub frame shifted left so it sits unobstructed beside the right Login card */}
      <div className="absolute inset-0 lg:-translate-x-[12%]">
        {/* Static poster (mobile <768px & prefers-reduced-motion) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={getFrameUrl(0)}
          alt=""
          className="h-full w-full object-cover"
          style={{
            objectPosition: "50% 48%",
            filter: "url(#da-unsharp) contrast(1.08) saturate(1.1)",
            opacity: hasFirstFrame || readyCount > 0 ? 0 : 1,
          }}
        />

        {/* Single-frame crisp canvas (no alpha ghosting, no blur) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          style={{
            filter: "url(#da-unsharp) contrast(1.08) saturate(1.1)",
            opacity: hasFirstFrame || readyCount > 0 ? 1 : 0,
          }}
        />
      </div>

      {/* Subtle film grain (opacity ~0.04) to soften upscaling on large monitors */}
      <div
        className="absolute inset-0"
        style={{
          opacity: 0.04,
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          backgroundRepeat: "repeat",
        }}
      />

      {/* Light navy overlay (0.10 -> 0.30 over hub, darker only behind right card) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(100deg, rgba(5,13,27,0.10) 0%, rgba(5,13,27,0.18) 46%, rgba(5,13,27,0.30) 68%, rgba(5,13,27,0.62) 100%)",
        }}
      />

      {/* Edge-only vignette — leaves center-left hub sharp & clear */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 38% 48%, transparent 48%, rgba(5,13,27,0.38) 85%, rgba(3,8,18,0.68) 100%)",
        }}
      />
    </div>
  );
}
