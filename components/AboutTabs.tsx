"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { aboutTabs, ABOUT_TODO } from "@/lib/about";

/**
 * The About card's pill tabs + body copy.
 *
 * Measured from "Website sections./Eighth and last season.png" at 1920: three
 * 212×42 pills with 26px gaps filling the card's 690px content column, and the
 * body 25px Jost Light on a 30px line grid whose first line starts 62px under
 * the pills.
 */
export default function AboutTabs() {
  const [selected, setSelected] = useState(0);

  /* The tabs have very different copy lengths, so the card changed height in a
     jump. Boss wants every such resize to glide: the body is a fixed-height
     box, measured after each render (auto → auto cannot transition) and kept
     in sync by a ResizeObserver. */
  const bodyRef = useRef<HTMLDivElement>(null);
  const [bodyHeight, setBodyHeight] = useState<number | null>(null);

  /* Same treatment as the FAQ tabs: one black pill that slides and resizes to
     the selected tab instead of each button flipping its own background. */
  const tabListRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const list = tabListRef.current;
    if (!list) return;
    const measure = () => {
      const button = list.querySelectorAll<HTMLElement>('[role="tab"]')[selected];
      if (!button) return;
      setPill({ x: button.offsetLeft, w: button.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(measure).catch(() => undefined);
    return () => window.removeEventListener("resize", measure);
  }, [selected]);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const measure = () => setBodyHeight(body.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[role="tab"]');
    const current = target?.dataset.index !== undefined ? Number(target.dataset.index) : selected;
    const last = aboutTabs.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = current === last ? 0 : current + 1;
    else if (event.key === "ArrowLeft") next = current === 0 ? last : current - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    setSelected(next);
    event.currentTarget
      .querySelectorAll<HTMLElement>('[role="tab"]')
      [next]?.focus();
  };

  return (
    <>
      <div
        ref={tabListRef}
        role="tablist"
        aria-label="About topics"
        onKeyDown={onKeyDown}
        className="relative flex flex-wrap gap-[clamp(8px,1.35vw,26px)]"
      >
        {/* Sliding active pill — decorative, behind the labels. */}
        <span
          aria-hidden="true"
          style={
            pill
              ? { transform: `translate3d(${pill.x}px, 0, 0)`, width: `${pill.w}px` }
              : undefined
          }
          className="pointer-events-none absolute top-0 left-0 z-[1] h-[clamp(34px,2.19vw,42px)] w-0 rounded-full bg-ink transition-[transform,width] duration-[500ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] motion-reduce:transition-none"
        />
        {aboutTabs.map((item, index) => {
          const active = index === selected;
          return (
            <button
              key={item.id}
              id={`about-tab-${item.id}`}
              role="tab"
              type="button"
              data-index={index}
              aria-selected={active}
              aria-controls={`about-panel-${item.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setSelected(index)}
              className={`relative h-[clamp(34px,2.19vw,42px)] shrink-0 grow basis-[clamp(96px,6.6vw,130px)] rounded-full px-[clamp(14px,1.04vw,20px)] font-body text-[clamp(13px,0.8625vw,16.5px)] leading-none font-normal transition-colors duration-[500ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] motion-reduce:transition-none ${
                active ? "bg-transparent text-white" : "bg-white text-ink hover:bg-white/80"
              }`}
            >
              <span className="relative z-[2]">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div
        style={bodyHeight === null ? undefined : { height: bodyHeight }}
        className="overflow-hidden transition-[height] duration-[650ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none"
      >
        <div ref={bodyRef}>
      {aboutTabs.map((item, index) => {
        if (index !== selected) {
          return (
            <div
              key={item.id}
              id={`about-panel-${item.id}`}
              role="tabpanel"
              aria-labelledby={`about-tab-${item.id}`}
              hidden
            />
          );
        }
        const pending = item.paragraphs[0] === ABOUT_TODO;
        return (
          <div
            key={item.id}
            id={`about-panel-${item.id}`}
            role="tabpanel"
            aria-labelledby={`about-tab-${item.id}`}
            tabIndex={0}
            className="fade-swap pt-[clamp(28px,3.23vw,62px)] space-y-[clamp(10px,0.94vw,18px)] focus-visible:outline-none"
          >
            {item.paragraphs.map((paragraph, i) => (
              <p
                key={i}
                className={`font-body text-[clamp(16px,0.975vw,18.75px)] leading-[clamp(20px,1.1719vw,22.5px)] font-light text-ink ${
                  pending ? "italic opacity-70" : ""
                }`}
              >
                {/* **bold** in the copy renders as a real <strong>. */}
                {paragraph.split(/\*\*(.+?)\*\*/g).map((part, partIndex) =>
                  partIndex % 2 === 1 ? (
                    <strong key={partIndex} className="font-semibold">
                      {part}
                    </strong>
                  ) : (
                    part
                  ),
                )}
              </p>
            ))}
          </div>
        );
      })}
        </div>
      </div>
    </>
  );
}
