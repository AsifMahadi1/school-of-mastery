"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/siteConfig";

/**
 * Spotlight geometry (design values at the 1920px design width).
 *
 * The radius started at the mockup's 170px at 1920 and scales DOWN with the
 * viewport, because the hero image is `object-cover`: on a narrow screen the same
 * circle covers a much larger slice of the picture, so a fixed radius reads as an
 * oversized blob on a phone and as a small dot on a wide monitor. Boss asked for
 * a bigger circle on DESKTOP (Dec 2026: 'সেই সার্কেলটা ডেক্সটপের জন্য আরেকটু বড়
 * করতে হবে', then 'আরেকটু বড় কর দেখি'), so the design value is now 250px
 * (= 500px across, up from the mockup's 340px) — measured as a 288 → ~425px
 * solid-core span at 1920 — while the touch floor stays 84px so small devices
 * are untouched ('ছোট ডিভাইসে ছোট').
 * Recomputed on every pointer move, so a resize needs no listener.
 */
const SPOT_RADIUS_MAX = 250;
const SPOT_RADIUS_MIN = 84;
const SPOT_RADIUS_VW = 250 / 1920;

function spotRadius(): number {
  const vw = typeof window === "undefined" ? 1920 : window.innerWidth;
  return Math.round(Math.min(SPOT_RADIUS_MAX, Math.max(SPOT_RADIUS_MIN, vw * SPOT_RADIUS_VW)));
}

const SPOT_LERP = 0.18;

/**
 * Hero video renditions (Boss, Dec 2026: "যাদের ইন্টারনেট কনেকশন দুর্বল, তাদের
 * ক্ষেত্রে … সমস্যা হতে পারে … এটা কিভাবে সলভ করা যায়").
 *
 * The single 30MB 1080p file is gone: it was `preload="auto"`, so a phone on 3G
 * started pulling 5.5Mbps the moment the page opened. There are now three
 * renditions of the same 42s clip (24fps, light denoise, faststart) and the
 * source is chosen from the viewport and the connection. On a weak link nothing
 * is downloaded at all — the poster stays and the play control loads the
 * smallest rendition on demand (a real user gesture, so browser policy is happy).
 *
 *   480p → 2.7MB   720p → 4.9MB   1080p → 10MB   (master: media/sim-racing-master.mp4)
 */
const HERO_VIDEO = {
  low: "/videos/hero-480.mp4",
  mid: "/videos/hero-720.mp4",
  high: "/videos/hero-1080.mp4",
} as const;
const HERO_POSTER = "/images/hero-bg.jpg";

type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
};

/**
 * Which rendition to fetch, or "" for "poster only".
 *
 * Safari and Firefox have no Network Information API: with no data we assume a
 * normal connection and pick by viewport, which is what every other site does.
 * `saveData` and 2G/3G are respected because that is exactly the case Boss
 * asked about.
 */
function pickHeroVideo(): string {
  const connection = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (connection?.saveData) return "";
  const type = connection?.effectiveType;
  if (type === "slow-2g" || type === "2g" || type === "3g") return "";

  const width = window.innerWidth;
  const wanted = width >= 1440 ? HERO_VIDEO.high : width >= 768 ? HERO_VIDEO.mid : HERO_VIDEO.low;
  /* A "4g" that reports under ~1.5Mbps still cannot stream 1080p. */
  if (connection?.downlink !== undefined && connection.downlink < 1.5) return HERO_VIDEO.low;
  return wanted;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const spotRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const manuallyPaused = useRef(false);
  const heroVisible = useRef(true);
  const dragging = useRef(false);

  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  /** "" = poster only (weak connection, or the visitor has not asked for video). */
  const [videoSrc, setVideoSrc] = useState("");

  const paused = !playing;

  /* Choose the rendition after the page has settled, so the video never
   * competes with the poster (the hero's LCP) for bandwidth. */
  useEffect(() => {
    let cancelled = false;
    const choose = () => {
      if (cancelled) return;
      const src = pickHeroVideo();
      if (src) setVideoSrc(src);
    };

    if (document.readyState === "complete") {
      const timer = window.setTimeout(choose, 300);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    window.addEventListener("load", choose, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", choose);
    };
  }, []);

  /* Once a source lands, load it and start it if the visitor has not paused. */
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSrc) return;
    video.load();
    if (!manuallyPaused.current && heroVisible.current && document.visibilityState === "visible") {
      void video.play().catch(() => undefined);
    }
  }, [videoSrc]);

  /* ------------------------------------------------------------------ *
   * 1. Autoplay with sound, with the one-time-gesture unmute fallback.
   * ------------------------------------------------------------------ */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncMuted = () => setMuted(video.muted);
    const syncPlaying = () => setPlaying(!video.paused);
    const syncTime = () => {
      if (!dragging.current) setProgress(video.currentTime);
    };
    const syncDuration = () => setDuration(Number.isFinite(video.duration) ? video.duration : 0);

    video.addEventListener("volumechange", syncMuted);
    video.addEventListener("play", syncPlaying);
    video.addEventListener("pause", syncPlaying);
    video.addEventListener("timeupdate", syncTime);
    video.addEventListener("loadedmetadata", syncDuration);
    video.addEventListener("durationchange", syncDuration);

    // Initialise from the element itself — the metadata may already be loaded
    // before React hydrates (duration would otherwise stay 0).
    syncMuted();
    syncPlaying();
    syncTime();
    syncDuration();

    let cleanupGesture: (() => void) | null = null;

    const start = async () => {
      // Try unmuted autoplay first — most browsers reject it (NotAllowedError).
      video.muted = false;
      try {
        await video.play();
        return;
      } catch {
        /* blocked: fall back to muted autoplay + first-gesture unmute */
      }

      video.muted = true;
      try {
        await video.play();
      } catch {
        /* autoplay fully blocked — the user can start it from the control */
      }

      const gestures: Array<keyof WindowEventMap> = ["pointerdown", "keydown", "touchend"];
      /* The first gesture unmutes the video — except when it lands on the MUTE
       * button itself, where the control must win: clicking the speaker fired
       * this handler (pointerdown → muted = false) AND then toggleMute (click →
       * muted = true), netting out to no change so the first click read as dead.
       * Any use of the speaker also disarms the gesture, so a later click
       * elsewhere can never silently undo the user's mute choice. */
      const unmute = (event: Event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target?.closest("[data-mute-toggle]")) {
          video.muted = false;
          void video.play().catch(() => undefined);
        }
        cleanupGesture?.();
      };
      cleanupGesture = () => {
        gestures.forEach((event) => window.removeEventListener(event, unmute));
        cleanupGesture = null;
      };
      gestures.forEach((event) => window.addEventListener(event, unmute, { passive: true }));
    };

    void start();

    return () => {
      video.removeEventListener("volumechange", syncMuted);
      video.removeEventListener("play", syncPlaying);
      video.removeEventListener("pause", syncPlaying);
      video.removeEventListener("timeupdate", syncTime);
      video.removeEventListener("loadedmetadata", syncDuration);
      video.removeEventListener("durationchange", syncDuration);
      cleanupGesture?.();
    };
  }, []);

  /* ------------------------------------------------------------------ *
   * 2. Pause off-screen / on a hidden tab, resume when it was not a
   *    deliberate user pause.
   * ------------------------------------------------------------------ */
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    const resume = () => {
      if (manuallyPaused.current) return;
      if (document.visibilityState !== "visible") return;
      void video.play().catch(() => undefined);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        heroVisible.current = entry.isIntersecting;
        if (entry.isIntersecting) resume();
        else video.pause();
      },
      { threshold: 0.2 },
    );
    observer.observe(section);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") video.pause();
      else if (heroVisible.current) resume();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  /* ------------------------------------------------------------------ *
   * 3. Paused-thumbnail colour spotlight (hover / touch, lerp-smoothed).
   * ------------------------------------------------------------------ */
  useEffect(() => {
    const section = sectionRef.current;
    const layer = spotRef.current;
    if (!section || !layer) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = { x: 0, y: 0, tx: 0, ty: 0, r: 0, tr: 0, tracking: false };
    let frame = 0;

    const apply = () => {
      layer.style.setProperty("--spot-x", `${state.x.toFixed(1)}px`);
      layer.style.setProperty("--spot-y", `${state.y.toFixed(1)}px`);
      layer.style.setProperty("--spot-r", `${state.r.toFixed(1)}px`);
    };

    const step = () => {
      frame = 0;
      if (reduceMotion) {
        state.x = state.tx;
        state.y = state.ty;
        state.r = state.tr;
        apply();
        return;
      }
      const ease = (current: number, target: number) => current + (target - current) * SPOT_LERP;
      state.x = ease(state.x, state.tx);
      state.y = ease(state.y, state.ty);
      state.r = ease(state.r, state.tr);
      apply();
      const settled =
        Math.abs(state.tx - state.x) < 0.5 &&
        Math.abs(state.ty - state.y) < 0.5 &&
        Math.abs(state.tr - state.r) < 0.5;
      if (settled) {
        state.x = state.tx;
        state.y = state.ty;
        state.r = state.tr;
        apply();
      } else {
        frame = window.requestAnimationFrame(step);
      }
    };

    const kick = () => {
      if (frame === 0) frame = window.requestAnimationFrame(step);
    };

    const toLocal = (clientX: number, clientY: number) => {
      const rect = section.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const onPointerMove = (event: PointerEvent) => {
      const { x, y } = toLocal(event.clientX, event.clientY);
      if (!state.tracking) {
        // first contact: start under the pointer, grow the radius from 0
        state.x = x;
        state.y = y;
        state.tracking = true;
      }
      state.tx = x;
      state.ty = y;
      state.tr = spotRadius();
      kick();
    };

    const hide = () => {
      state.tracking = false;
      state.tr = 0;
      kick();
    };

    const onPointerLeave = () => hide();
    const onPointerEnd = (event: PointerEvent) => {
      // Only the pen needs this: for touch the browser fires `pointercancel` the
      // moment it treats the drag as a page pan (the touch listeners below keep
      // tracking through it and `touchend` hides the circle), and a mouse
      // releases its button all the time without meaning to dismiss the circle.
      if (event.pointerType === "pen") hide();
    };

    /**
     * Touch is handled through touch events, not pointer events: the browser
     * fires `pointercancel` as soon as it decides a finger drag is a page pan,
     * which would kill the circle mid-gesture. Passive touch listeners keep
     * working while the page scrolls.
     */
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      const { x, y } = toLocal(touch.clientX, touch.clientY);
      if (!state.tracking) {
        state.x = x;
        state.y = y;
        state.tracking = true;
      }
      state.tx = x;
      state.ty = y;
      state.tr = spotRadius();
      kick();
    };

    section.addEventListener("pointermove", onPointerMove, { passive: true });
    section.addEventListener("pointerleave", onPointerLeave);
    section.addEventListener("pointerup", onPointerEnd);
    section.addEventListener("pointercancel", onPointerEnd);
    section.addEventListener("touchmove", onTouchMove, { passive: true });
    section.addEventListener("touchend", hide, { passive: true });
    section.addEventListener("touchcancel", hide, { passive: true });

    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", onPointerLeave);
      section.removeEventListener("pointerup", onPointerEnd);
      section.removeEventListener("pointercancel", onPointerEnd);
      section.removeEventListener("touchmove", onTouchMove);
      section.removeEventListener("touchend", hide);
      section.removeEventListener("touchcancel", hide);
    };
  }, []);

  /* ------------------------------------------------------------------ *
   * Controls
   * ------------------------------------------------------------------ */
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    /* Nothing was downloaded (weak connection): the play control is the visitor
     * explicitly asking for the video, so fetch the lightest rendition. */
    if (!videoSrc) {
      manuallyPaused.current = false;
      setVideoSrc(HERO_VIDEO.low);
      return;
    }
    if (video.paused) {
      manuallyPaused.current = false;
      void video.play().catch(() => undefined);
    } else {
      manuallyPaused.current = true;
      video.pause();
    }
  }, [videoSrc]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    if (!video.muted) void video.play().catch(() => undefined);
  }, []);

  const seekToRatio = useCallback((clientX: number) => {
    const video = videoRef.current;
    const track = trackRef.current;
    if (!video || !track || !Number.isFinite(video.duration)) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    video.currentTime = ratio * video.duration;
    setProgress(video.currentTime);
  }, []);

  const pct = duration > 0 ? Math.min(100, Math.max(0, (progress / duration) * 100)) : 0;

  /* Height: 86svh, not 100svh. In the mockups the hero frame's bottom third
   * belongs to the black gap + the video strip that follows it: hero.png puts
   * the strip's top edge at 1080/1313 of the first screen (= 82.3%), right
   * below the hero content (whose 93px bottom padding then reads as the gap
   * between the tagline pill and the strip, exactly as drawn). At 100svh the
   * strip would start below the fold instead of inside it.
   *
   * 82.3svh → 86svh is Boss's later instruction: the hero's headline lockup
   * AND the strip below it both sit a little too high on the first screen, and
   * this single number moves the whole bottom-anchored hero block plus the
   * strip edge down together (the strip starts at the hero's bottom edge, so
   * the 93px pill-to-strip gap is preserved). Tune THIS value to nudge both. */
  return (
    <section
      id="welcome"
      ref={sectionRef}
      className="relative isolate h-[86svh] min-h-[560px] w-full overflow-hidden bg-black"
    >
      {/* Background video (design is black & white → CSS grayscale) */}
      <video
        ref={videoRef}
        src={videoSrc || undefined}
        poster={HERO_POSTER}
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 z-0 h-full w-full scale-[1.35] object-cover grayscale"
      />

      {/* Darkening + bottom gradient into the black page background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-black/45 via-black/25 to-black/60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[46%] bg-gradient-to-t from-black via-black/70 to-transparent"
      />

      {/* Paused thumbnail + colour spotlight (same image, two layers) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 ${
          paused ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="absolute inset-0 scale-[1.35] bg-cover bg-center grayscale"
          style={{ backgroundImage: `url(${HERO_POSTER})` }}
        />
        <div
          ref={spotRef}
          className="hero-spot absolute inset-0 scale-[1.35] bg-cover bg-center"
          style={{ backgroundImage: `url(${HERO_POSTER})` }}
        />
        {/* Same bottom fade as the live video above: the poster layers sit
            after that gradient in the DOM and would otherwise end in a hard
            edge against the black page. Re-applying it on top melts the
            image's lower edge into the background while paused. */}
        <div className="absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-black via-black/70 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-20 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-end px-5 pb-[clamp(56px,8.6vw,93px)]">
        <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-0">
          {/* Heading + tagline pill (the pill matches the heading width) */}
          <div className="w-fit">
            <p
              data-reveal
              className="font-body hero-kicker mb-[clamp(4px,0.63vw,12px)] leading-[1.15] font-light text-white"
            >
              Welcome to
            </p>
            <h1
              data-reveal
              className="font-display hero-display [--reveal-delay:90ms] leading-[1.15] text-white uppercase"
            >
              THE SCHOOL
              <br />
              OF MASTERY
            </h1>
            {/* Tagline pill — same interactive treatment as the navbar's
                Enroll Now button (gold → gold-deep hover) and, like it,
                links to the enrollment form. */}
            <a
              href={siteConfig.enrollHref}
              data-reveal="pop"
              className="mt-[clamp(4px,0.42vw,8px)] flex w-full min-h-[clamp(46px,3.07vw,59px)] items-center justify-center gap-[clamp(10px,1.35vw,26px)] rounded-full bg-gold px-4 py-2 transition-colors duration-300 hover:bg-gold-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold [--reveal-delay:180ms] lg:h-[clamp(46px,3.07vw,59px)] lg:py-0"
            >
              <span className="font-body text-center text-[clamp(15px,1.365vw,26.25px)] leading-tight font-medium text-charcoal">
                {siteConfig.tagline}
              </span>
              <Image
                src="/icons/upward-trend.png"
                alt=""
                width={512}
                height={512}
                className="h-[clamp(24px,2.86vw,55px)] w-auto shrink-0 object-contain"
              />
            </a>
          </div>

          {/* Video controls — same row as the pill on desktop, below it on mobile.
              `.hero-controls` keeps them clear of the floating call/WhatsApp
              buttons between lg and 1640px (see globals.css).

              MUTE STATE: the icon set ships no volume-off glyph, and the button
              used to draw `medium-volume.png` in BOTH states, so muting changed
              nothing on screen (Boss: 'মিউট করলে স্পিকার আইকনটা চেঞ্জ হচ্ছে না').
              The client's own speaker art is kept — the muted state strikes the
              SAME glyph through with a white slash rather than swapping in
              different artwork, so nothing about the design's icon can differ. */}
          <div
            data-reveal
            className="hero-controls flex items-center gap-[clamp(10px,1.3vw,25px)] [--reveal-delay:260ms] lg:mb-[14px]"
          >
            <button
              type="button"
              data-mute-toggle
              onClick={toggleMute}
              aria-label={muted ? "Unmute video" : "Mute video"}
              aria-pressed={!muted}
              className="relative grid place-items-center text-white transition-opacity hover:opacity-80"
            >
              <Image
                src="/icons/medium-volume.png"
                alt=""
                width={512}
                height={512}
                className="h-[clamp(19px,1.19vw,23px)] w-auto brightness-0 invert"
              />
              {/* Muted: a diagonal strike through the speaker (`inset-0 m-auto`
                  centres it reliably inside the grid button). */}
              {muted ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 m-auto h-[clamp(26px,1.72vw,33px)] w-[clamp(2px,0.185vw,3.5px)] rotate-45 rounded-full bg-white"
                />
              ) : null}
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause video" : "Play video"}
              className="grid h-[clamp(16px,0.99vw,19px)] w-[clamp(14px,0.89vw,17px)] place-items-center text-white transition-opacity hover:opacity-80"
            >
              <svg viewBox="0 0 17 19" aria-hidden="true" className="h-full w-full fill-current">
                {playing ? (
                  <path d="M0 0h6v19H0zM11 0h6v19h-6z" />
                ) : (
                  <path d="M0 0l17 9.5L0 19z" />
                )}
              </svg>
            </button>

            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Video progress"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration) || 0}
              aria-valuenow={Math.round(progress) || 0}
              aria-valuetext={`${formatTime(progress)} of ${formatTime(duration)}`}
              onPointerDown={(event) => {
                dragging.current = true;
                event.currentTarget.setPointerCapture(event.pointerId);
                seekToRatio(event.clientX);
              }}
              onPointerMove={(event) => {
                if (dragging.current) seekToRatio(event.clientX);
              }}
              onPointerUp={(event) => {
                dragging.current = false;
                event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onPointerCancel={() => {
                dragging.current = false;
              }}
              onKeyDown={(event) => {
                const video = videoRef.current;
                if (!video) return;
                if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                  event.preventDefault();
                  const step = event.key === "ArrowRight" ? 5 : -5;
                  video.currentTime = Math.min(
                    video.duration || 0,
                    Math.max(0, video.currentTime + step),
                  );
                  setProgress(video.currentTime);
                }
              }}
              className="flex h-[clamp(20px,1.3vw,25px)] w-[clamp(80px,8.65vw,166px)] cursor-pointer items-center"
            >
              <div className="relative h-[3px] w-full rounded-full bg-white/85">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-white"
                  style={{ width: `${pct}%` }}
                />
                <span
                  className="absolute top-1/2 size-[clamp(9px,0.57vw,11px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
                  style={{ left: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
