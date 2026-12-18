"use client";

import { useEffect, useRef } from "react";

/**
 * Brand-colour glow that follows the pointer (Boss's teacher asked for the
 * particle-network background to go, replaced by "the brand colour softly
 * following the mouse at all times").
 *
 * A full-bleed `aria-hidden` layer behind a section's content: two flat gold
 * radial gradients (a wide faint halo plus a small brighter core) painted at
 * the pointer's position, eased towards it each frame so the light trails the
 * cursor instead of snapping. Nothing is drawn until the pointer is actually
 * over the page, and touch devices (no hover) never get the layer.
 *
 * Colours come from the theme's gold (#f4d392) at low alpha, so the effect stays
 * a whisper over the black sections.
 */
type MouseGlowProps = {
  /** Peak alpha of the inner core (0-1). */
  strength?: number;
  className?: string;
};

export default function MouseGlow({ strength = 0.16, className = "" }: MouseGlowProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover)").matches) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = { x: 0, y: 0, tx: 0, ty: 0, shown: false };
    let frame = 0;

    const paint = () => {
      el.style.setProperty("--glow-x", `${state.x.toFixed(1)}px`);
      el.style.setProperty("--glow-y", `${state.y.toFixed(1)}px`);
    };

    const step = () => {
      frame = 0;
      state.x += (state.tx - state.x) * 0.09;
      state.y += (state.ty - state.y) * 0.09;
      paint();
      if (Math.abs(state.tx - state.x) > 0.5 || Math.abs(state.ty - state.y) > 0.5) {
        frame = window.requestAnimationFrame(step);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (!state.shown) {
        state.shown = true;
        state.x = x;
        state.y = y;
        el.style.opacity = "1";
        paint();
      }
      state.tx = x;
      state.ty = y;
      if (reduceMotion) {
        state.x = x;
        state.y = y;
        paint();
        return;
      }
      if (frame === 0) frame = window.requestAnimationFrame(step);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-700 ${className}`}
      style={{
        backgroundImage: [
          `radial-gradient(240px circle at var(--glow-x, 50%) var(--glow-y, 50%), rgba(244, 211, 146, ${strength}), transparent 70%)`,
          `radial-gradient(680px circle at var(--glow-x, 50%) var(--glow-y, 50%), rgba(244, 211, 146, ${strength * 0.45}), transparent 70%)`,
        ].join(", "),
      }}
    />
  );
}
