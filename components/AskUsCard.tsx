"use client";

import { useEffect, useRef, useState } from "react";

import AskUsForm from "@/components/AskUsForm";
import { faqCard } from "@/lib/faq";

/**
 * "Got more questions?" — the FAQ card, back inside the FAQ panel.
 *
 * Boss (Dec 2026): '"Got more questions? " এই বক্সটা শুধু QUESTIONS ASKED
 * FREQUENTLY সেকশনের মধ্যেই থাকবে। এই সেকশনের বাম দিকে কোণায়. and Ask us বাটনে
 * ক্লিক করলে এটার প্রস্থ একটু বাড়বে, উন্নত হয় সুন্দরভাবে লেখা যাচ্ছে না মনে হয়.'
 *
 * So the page-wide floating widget is gone: the card lives in the FAQ panel's own
 * left column again — the column the design laid out for it — pinned with
 * `position: sticky` so it stays in view while the visitor reads this section's
 * questions and leaves with the section. Its contents are the design's own
 * (heading, body, gold "Ask Us" button) with the slow up-and-down float from
 * globals.css (.ask-float), which pauses while the form is open and is switched
 * off entirely under prefers-reduced-motion.
 *
 * Clicking "Ask Us" reveals the name / phone / question fields + the Send button
 * (components/AskUsForm.tsx) and widens the box: the panel's left column is only
 * 238px at the 1920 design width, too cramped to type in. The extra width reaches
 * into the column gap, so the question column is never covered. Escape or the ×
 * closes it again and hands the focus back to the button.
 */
export default function AskUsCard() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpen = useRef(false);

  // Hand the focus back to the "Ask Us" button when the form closes — including
  // after Escape. Guarded by `wasOpen` so the button is never focused on load.
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    const id = window.setTimeout(() => buttonRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    const id = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>("#ask-name")?.focus();
    }, 60);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(id);
    };
  }, [open]);

  return (
    <div
      data-open={open ? "true" : "false"}
      className={`ask-float relative z-20 mx-auto w-full transition-[width,max-width] duration-300 ease-out motion-reduce:transition-none md:mx-0 md:max-w-none ${
        open
          ? "max-w-[min(400px,100%)] md:w-[clamp(290px,17.2vw,330px)]"
          : "max-w-[320px] md:w-[clamp(180px,12.4vw,238px)]"
      }`}
    >
      <div
        ref={panelRef}
        className="relative rounded-[clamp(16px,1.04vw,20px)] bg-white px-[clamp(14px,1.15vw,22px)] pt-[clamp(18px,1.61vw,31px)] pb-[clamp(18px,1.72vw,33px)] text-center shadow-[0_clamp(8px,0.6vw,12px)_clamp(20px,1.6vw,30px_rgba(0,0,0,0.12))]"
      >
        {open ? (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close the question form"
            className="absolute top-[clamp(8px,0.6vw,11px)] right-[clamp(8px,0.6vw,11px)] flex size-[clamp(20px,1.25vw,24px)] items-center justify-center rounded-full text-[clamp(14px,0.83vw,16px)] leading-none text-ink/60 transition-colors hover:bg-black/5 hover:text-ink"
          >
            <span aria-hidden="true">×</span>
          </button>
        ) : null}

        <p className="font-body text-[clamp(15px,0.83vw,16px)] leading-[clamp(20px,0.9375vw,18px)] font-semibold text-ink">
          {faqCard.heading}
        </p>
        <p className="mt-[clamp(4px,0.31vw,6px)] font-body text-[clamp(14px,0.6638vw,12.75px)] leading-[clamp(20px,0.9375vw,18px)] font-light text-ink">
          {faqCard.body}
        </p>

        <AskUsForm open={open} />

        {!open ? (
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={false}
            aria-controls="ask-us-form"
            className="mt-[clamp(14px,1.2vw,23px)] flex h-[clamp(30px,1.82vw,35px)] w-full items-center justify-center rounded-full bg-gold font-body text-[clamp(15px,0.9375vw,18px)] leading-none font-semibold text-ink transition-colors duration-200 hover:bg-gold-deep"
          >
            {faqCard.cta.label}
          </button>
        ) : null}
      </div>
    </div>
  );
}
