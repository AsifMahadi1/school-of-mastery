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

  /** Nothing to step through when the cards nearly fill the column. */
  const canStep = stepWidth > 0 && travel > stepWidth * MIN_TRAVEL_RATIO;
  const resting = offscreen || hovered || cooldown || reducedMotion || !canStep;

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
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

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
    <div
      ref={scrollerRef}
      role="region"
      aria-label="What to expect from the course — scrollable list of cards"
      tabIndex={0}
      data-reveal-group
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
      className="course-cards marquee-column cursor-grab"
    >
      <ul className="flex items-stretch gap-[clamp(20px,1.2vw,23px)]">
        {courseCards.map((card, index) => (
          <li
            key={card.number}
            data-reveal
            style={{ "--reveal-delay": `${index * 70}ms` } as CSSProperties}
            className="w-[clamp(280px,17.45vw,335px)] shrink-0"
          >
            <article className="flex h-[clamp(300px,17.7vw,340px)] flex-col justify-between rounded-[clamp(16px,1.04vw,20px)] bg-white px-[clamp(24px,1.875vw,36px)] pt-[clamp(20px,1.35vw,26px)] pb-[clamp(34px,2.3vw,44px)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_45px_-14px_rgba(0,0,0,0.65)]">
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

              <div>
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
  );
}
