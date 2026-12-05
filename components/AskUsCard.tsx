"use client";

import { useEffect, useRef, useState } from "react";

import AskUsForm from "@/components/AskUsForm";
import { faqCard } from "@/lib/faq";

/**
 * "Got more questions?" — the FAQ card, now a floating widget.
 *
 * Boss (Dec 2026): 'get more questions এই বক্সটা আগে যেমন ছিল তেমনি থাকুক, কিন্তু
 * এটা সাইডে ভাসতে থাকবে এবং উপরে নিচে মুভ করার মত অ্যানিমেশন থাকবে। Ask us বাটনে
 * ক্লিক করলে নাম ফোন নাম্বার এবং প্রশ্ন করার বক্স গুলো চলে আসবে। এবং send বাটন থাকবে।'
 *
 * So the card left the FAQ panel (its old top-left slot in the panel's grid is now
 * empty, exactly as the panel was designed around it) and became a widget pinned
 * to the left edge of the viewport, opposite the call/WhatsApp pair — the same
 * contents as before (heading, body, gold "Ask Us" button) with a slow up-and-down
 * float added in globals.css (.ask-float). The float pauses while the form is open
 * so nothing moves under the visitor's fingers, and it is switched off entirely
 * under prefers-reduced-motion.
 *
 * Clicking "Ask Us" reveals the name / phone / question fields + the Send button
 * (components/AskUsForm.tsx) inside the same box; Escape or the × closes it again
 * and the first field takes focus on open.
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
        buttonRef.current?.focus();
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
      className="ask-float fixed bottom-[clamp(14px,2.3vw,33px)] left-[clamp(12px,1.5vw,29px)] z-40 w-[clamp(184px,14.1vw,271px)]"
    >
      <div
        ref={panelRef}
        className="relative rounded-[clamp(16px,1.04vw,20px)] bg-white px-[clamp(14px,1.15vw,22px)] pt-[clamp(18px,1.61vw,31px)] pb-[clamp(18px,1.72vw,33px)] text-center shadow-[0_clamp(8px,0.6vw,12px)_clamp(20px,1.6vw,30px_rgba(0,0,0,0.16))]"
      >
        {open ? (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              buttonRef.current?.focus();
            }}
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
