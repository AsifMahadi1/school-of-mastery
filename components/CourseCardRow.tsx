"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { courseCards } from "@/lib/courseCards";

/**
 * Course card row — a stepped autoplay carousel built on a NATIVE horizontal
 * scroller, so it can always be moved by hand (finger swipe, trackpad, mouse
 * drag, keyboard) while a timer advances it one card at a time and rests in
 * between. At the end of the row it sweeps all the way back to the start in one
 * visible movement.
 *
 * Boss: 'নতুন নতুন একটা স্ক্রিনে আসবে এবং থেমে যাবে, আবার আরেকটা আসবে';
 * 'এরকম ইনফিনিটি স্ক্রল দরকার নেই — শেষেরটা আসার পর বাম থেকে ডানে একটা বড় স্ক্রল
 * করে একেবারে শুরুতে চলে যাবে'; 'হাতে স্ক্রল করারও অপশন রেখো'.
 *
 * No clones and no seamless loop: the five cards are the whole DOM, so the
 * rewind is a real scroll back to 0, and the row keeps hard edges (no fade).
 * The autoplay rests while hovered/focused, for a moment after any manual
 * interaction, and while the row is off-screen; with prefers-reduced-motion it
 * never advances by itself.
 *
 * If the cards already fill the column (desktop: the row overflows by less than
 * a third of one card) there is nothing to step through, so the autoplay stays
 * off and manual scrolling is all that remains.
 *
 * The row is also the scroll-reveal group, so it reveals every card (with its
 * stagger) when it arrives — including the ones outside the viewport.
 */

/** How long the row rests on a card before stepping on. */
const STEP_HOLD_MS = 2600;
/** How long to stay paused after a manual interaction (drag, wheel, key). */
const INTERACTION_RESUME_MS = 3200;
/** A row must overflow by at least this share of a card to be worth stepping. */
const MIN_TRAVEL_RATIO = 0.35;

export default function CourseCardRow() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const resumeTimer = useRef<number | null>(null);

  const [stepWidth, setStepWidth] = useState(0);
  const [travel, setTravel] = useState(0);
  const [offscreen, setOffscreen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  /** Nothing to step through when the cards nearly fill the column. */
  const canStep = stepWidth > 0 && travel > stepWidth * MIN_TRAVEL_RATIO;
  const resting = offscreen || hovered || cooldown || reducedMotion || !canStep;

  /** Disable the arrow that points past the row's ends. */
  const syncEdges = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const max = scroller.scrollWidth - scroller.clientWidth;
    setAtStart(scroller.scrollLeft <= 2);
    setAtEnd(scroller.scrollLeft >= max - 2);
  }, []);

  /* ------------------------------------------------------------------ *
   * Measure one step (card + gap) and the row's real travel.
   * ------------------------------------------------------------------ */
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const measure = () => {
      const list = scroller.querySelector<HTMLElement>("ul");
      const card = scroller.querySelector<HTMLElement>("li");
      if (!list || !card) return;
      const gap = Number.parseFloat(getComputedStyle(list).columnGap) || 0;
      setStepWidth(card.offsetWidth + gap);
      setTravel(scroller.scrollWidth - scroller.clientWidth);
      syncEdges();
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [syncEdges]);

  /* ------------------------------------------------------------------ *
   * Reduced motion: never advance on its own; the row stays a scroller.
   * ------------------------------------------------------------------ */
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  /* ------------------------------------------------------------------ *
   * Pause while the row is off-screen (also spares timers).
   * ------------------------------------------------------------------ */
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting), {
      threshold: 0,
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  /* ------------------------------------------------------------------ *
   * A manual gesture pauses the autoplay for a moment, then it resumes.
   * ------------------------------------------------------------------ */
  const pauseForInteraction = useCallback(() => {
    if (resumeTimer.current !== null) window.clearTimeout(resumeTimer.current);
    setCooldown(true);
    resumeTimer.current = window.setTimeout(() => {
      resumeTimer.current = null;
      setCooldown(false);
    }, INTERACTION_RESUME_MS);
  }, []);

  useEffect(
    () => () => {
      if (resumeTimer.current !== null) window.clearTimeout(resumeTimer.current);
    },
    [],
  );

  /* ------------------------------------------------------------------ *
   * Desktop arrow buttons: one card per press (clamped to the row's
   * ends), and the autoplay takes the same pause as any manual move.
   * ------------------------------------------------------------------ */
  const stepRow = useCallback(
    (direction: 1 | -1) => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const max = scroller.scrollWidth - scroller.clientWidth;
      const by = stepWidth > 0 ? stepWidth : scroller.clientWidth;
      const target = Math.min(max, Math.max(0, scroller.scrollLeft + direction * by));
      scroller.scrollTo({ left: target, behavior: reducedMotion ? "auto" : "smooth" });
      pauseForInteraction();
    },
    [stepWidth, reducedMotion, pauseForInteraction],
  );

  /* ------------------------------------------------------------------ *
   * The step timer: one card per beat, and a full sweep back to the start
   * once the row has reached the end.
   * ------------------------------------------------------------------ */
  useEffect(() => {
    if (resting) return;

    const timer = window.setInterval(() => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const max = scroller.scrollWidth - scroller.clientWidth;
      // at the end: sweep all the way back to the start in one movement
      const atEnd = scroller.scrollLeft >= max - 2;
      const target = atEnd ? 0 : Math.min(scroller.scrollLeft + stepWidth, max);
      scroller.scrollTo({ left: target, behavior: "smooth" });
    }, STEP_HOLD_MS);

    return () => window.clearInterval(timer);
  }, [resting, stepWidth]);

  return (
    <div>
      <div
        ref={scrollerRef}
        role="region"
        aria-label="What to expect from the course — list of cards"
        tabIndex={0}
        data-reveal-group
        onScroll={syncEdges}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setHovered(true)}
        onBlurCapture={() => setHovered(false)}
        onPointerDown={pauseForInteraction}
        onWheel={(event) => {
          // only a horizontal gesture is meant as "I am moving this row myself"
          if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) pauseForInteraction();
        }}
        onKeyDown={pauseForInteraction}
        className="course-cards marquee-column lg:cursor-grab"
      >
        <ul className="flex flex-col gap-[clamp(15px,1.2vw,23px)] lg:flex-row lg:items-stretch">
          {courseCards.map((card, index) => (
            <li
              key={card.number}
              data-reveal
              style={{ "--reveal-delay": `${index * 70}ms` } as CSSProperties}
              className="w-full lg:w-[clamp(280px,17.45vw,335px)] lg:shrink-0"
            >
            <article className="group flex h-[clamp(300px,17.7vw,340px)] flex-col justify-between rounded-[clamp(16px,1.04vw,20px)] bg-white px-[clamp(24px,1.875vw,36px)] pt-[clamp(20px,1.35vw,26px)] pb-[clamp(34px,2.3vw,44px)] transition-[transform,scale,box-shadow] duration-[650ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] will-change-[scale,box-shadow] hover:scale-[1.025] hover:shadow-[0_26px_55px_-18px_rgba(0,0,0,0.72)] motion-reduce:transition-none motion-reduce:hover:scale-100">
              <div className="flex items-center justify-between gap-3">
                <span className="grid size-[clamp(39px,2.45vw,47px)] shrink-0 place-items-center rounded-full bg-gold">
                  {card.glyph ? (
                    <span className="font-body text-[clamp(20px,0.9375vw,18px)] leading-none font-medium text-charcoal">
                      {card.glyph}
                    </span>
                  ) : (
                    <Image
                      src={card.icon ?? ""}
                      alt=""
                      width={512}
                      height={512}
                      className="h-[62%] w-[62%] object-contain"
                    />
                  )}
                </span>
                <span className="font-body text-[clamp(11px,0.585vw,11.25px)] leading-none font-normal text-[#c7c7c7]">
                  {card.number}
                </span>
              </div>

              {/* Boss: on hover the copy grows a touch instead of the card
                  jumping up (the lift was getting clipped by the scroller). */}
              <div className="origin-bottom-left transition-[transform,scale] duration-[650ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                <h3 className="font-body text-[clamp(21px,1.2vw,23.25px)] leading-[1.15] font-bold text-charcoal">
                  {card.title}
                </h3>
                <p className="mt-[clamp(8px,0.62vw,12px)] font-body text-[clamp(15px,0.78vw,15px)] leading-[1.45] font-light text-[#4a4a4a]">
                  {card.description}
                </p>
              </div>
            </article>
          </li>
        ))}
        </ul>
      </div>

      {/* Desktop-only paging arrows. Boss: two buttons under the cards on
          desktop for stepping left/right; mobile shows the cards stacked in
          one column, so there is nothing to page through and they stay off. */}
      <div className="marquee-column mt-[clamp(22px,1.9vw,38px)] hidden justify-center gap-[clamp(10px,0.9vw,16px)] lg:flex">
        <button
          type="button"
          onClick={() => stepRow(-1)}
          disabled={atStart}
          aria-label="Previous course cards"
          className="grid size-[clamp(48px,3.2vw,60px)] place-items-center rounded-full border border-white/30 text-white transition-colors duration-200 hover:border-gold hover:bg-gold hover:text-charcoal disabled:pointer-events-none disabled:opacity-30"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[45%]" fill="none">
            <path
              d="M15 5l-7 7 7 7"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => stepRow(1)}
          disabled={atEnd}
          aria-label="Next course cards"
          className="grid size-[clamp(48px,3.2vw,60px)] place-items-center rounded-full border border-white/30 text-white transition-colors duration-200 hover:border-gold hover:bg-gold hover:text-charcoal disabled:pointer-events-none disabled:opacity-30"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[45%]" fill="none">
            <path
              d="M9 5l7 7-7 7"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
