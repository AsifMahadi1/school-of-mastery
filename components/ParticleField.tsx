"use client";

import { useEffect, useRef } from "react";

/**
 * Decorative "particle network" background for the flat black sections.
 *
 * A full-bleed `aria-hidden` canvas behind a section's content: gold motes
 * drifting slowly, joined by hairline gold edges whenever they come within
 * ~`linkDistance`, and nudged away from the pointer. Boss picked this over the
 * engraved-rings pattern (Dec 2026: "Particle network আমার কাছে ভালো লেগেছে"),
 * so it replaces that vocabulary everywhere it appears — same language on every
 * section, only the density differs.
 *
 * Artwork rules:
 *   - the canvas paints BELOW the content: every section's top-level content
 *     wrapper carries `relative z-10` (this layer is `z-0`, pointer-events off);
 *   - motion is paused whenever the section is off-screen or the tab is hidden,
 *     and the loop is capped at ~40fps — six idle canvases cost nothing;
 *   - `prefers-reduced-motion` draws ONE static frame (pattern stays, motion
 *     does not), matching the site's other motion guards;
 *   - colours come from the theme's gold (`--color-gold` #f4d392) applied as
 *     flat colour at varying alpha — never a gradient fill.
 */
type ParticleFieldProps = {
  /** Multiplier on the area-based node count (default 1). */
  density?: number;
  /** Alpha of the dots (0-1). Edges scale down from this. */
  strength?: number;
  className?: string;
};

type Dot = { x: number; y: number; vx: number; vy: number; r: number };

const GOLD: [number, number, number] = [244, 211, 146];
const LINK = 140; // px — beyond this, two dots are not joined
const MAX_SPEED = 0.16; // px/frame at 40fps ≈ 6px/s: slow enough to read as calm
const REPEL = 150; // pointer influence radius (px)
const REPEL_PUSH = 3.2; // px/frame at the pointer centre, fading to 0 at REPEL

export default function ParticleField({
  density = 1,
  strength = 0.95,
  className = "",
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: -9999, y: -9999, active: false };

    let dots: Dot[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastDraw = 0;
    let running = false;
    let visible = true;

    const fit = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const build = () => {
      fit();
      const count = Math.round(
        Math.max(24, Math.min(140, ((width * height) / 14000) * density)),
      );
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * MAX_SPEED * 2,
        vy: (Math.random() - 0.5) * MAX_SPEED * 2,
        r: 1.1 + Math.random() * 1.7,
      }));

    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Every pair inside LINK is joined (constellation style, as in the demo
      // page) — at ~40-70 dots per section that is a few hundred segments, not
      // a wall of lines, and it closes the mesh the nearest-2 version left with
      // holes ('সংযোগকারী দাগগুলো বোঝা যাচ্ছেনা').
      ctx.lineWidth = 1.15;
      for (let i = 0; i < dots.length; i++) {
        const p = dots[i];
        for (let j = i + 1; j < dots.length; j++) {
          const q = dots[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d > LINK) continue;
          ctx.strokeStyle = `rgba(${GOLD[0]}, ${GOLD[1]}, ${GOLD[2]}, ${(
            (1 - d / LINK) * strength * 0.8
          ).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }

      for (const dot of dots) {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${GOLD[0]}, ${GOLD[1]}, ${GOLD[2]}, ${strength})`;
        ctx.fill();
      }
    };

    const step = () => {
      frame = 0;
      if (!visible || document.visibilityState !== "visible") {
        running = false;
        return;
      }
      const now = performance.now();
      if (now - lastDraw < 24) {
        frame = window.requestAnimationFrame(step); // ~40fps cap
        return;
      }
      lastDraw = now;

      for (const dot of dots) {
        dot.x += dot.vx;
        dot.y += dot.vy;
        if (dot.x < 0 || dot.x > width) dot.vx = -dot.vx;
        if (dot.y < 0 || dot.y > height) dot.vy = -dot.vy;

        if (pointer.active) {
          const dx = dot.x - pointer.x;
          const dy = dot.y - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < REPEL && d > 0.01) {
            // Push hardest under the cursor and fade to nothing at the edge of
            // the radius, so the mesh visibly parts instead of shivering: at
            // 40fps this clears a ~150px disc in well under a second.
            const push = ((1 - d / REPEL) * REPEL_PUSH + 0.35);
            dot.x += (dx / d) * push;
            dot.y += (dy / d) * push;
          }
        }
      }

      draw();
      frame = window.requestAnimationFrame(step);
    };

    const start = () => {
      if (reduceMotion || running) return;
      running = true;
      lastDraw = 0;
      frame = window.requestAnimationFrame(step);
    };
    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      running = false;
    };

    build();

    if (reduceMotion) {
      draw(); // one static frame: still a pattern, no motion
    } else {
      const observer = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          if (visible) start();
          else stop();
        },
        { threshold: 0.02, rootMargin: "200px 0px" },
      );
      observer.observe(canvas);

      const onVisibility = () => {
        if (document.visibilityState === "visible" && visible) start();
        else stop();
      };
      document.addEventListener("visibilitychange", onVisibility);

      const onPointerMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const rect = canvas.getBoundingClientRect();
        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
        pointer.active =
          pointer.x > -40 &&
          pointer.y > -40 &&
          pointer.x < rect.width + 40 &&
          pointer.y < rect.height + 40;
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });

      const resize = new ResizeObserver(() => {
        build();
        if (!running) draw();
      });
      resize.observe(canvas);

      return () => {
        stop();
        observer.disconnect();
        resize.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointermove", onPointerMove);
      };
    }

    const resize = new ResizeObserver(() => {
      build();
      draw();
    });
    resize.observe(canvas);
    return () => resize.disconnect();
  }, [density, strength]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      tabIndex={-1}
      data-particle-field=""
      className={`pointer-events-none absolute inset-0 z-0 h-full w-full ${className}`}
    />
  );
}
