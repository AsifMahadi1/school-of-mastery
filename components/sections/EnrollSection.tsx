import EnrollForm from "@/components/EnrollForm";
import SectionPattern from "@/components/SectionPattern";

/**
 * Section 5 — enrollment (id="#enroll").
 *
 * Layout follows "Website sections./fifth section.png": the script "Ready to"
 * hanging just left of the gold two-line heading, then the light-grey
 * enrollment card. Both are centred as one 928px column, so the heading lines
 * up with the card's left edge exactly like the design.
 *
 * BOTTOM SPACING: the section's own bottom padding is the single knob for the
 * gap between the form card and the FAQ section (the FAQ adds its own top
 * padding — setting both sides is how the gap doubles). The design's value was
 * 247px @1920, which rendered as a 325px ink gap; Boss asked for it reduced
 * (Dec 2026: 'ফর্ম এবং questions asked frequently সেশনের মাঝে গ্যাপ … এটা
 * কমাতে হবে'), so it is now clamp(40px, 5.83vw, 112px) → ~190px @1920,
 * ~144px @1440, ~111px @390.
 */
export default function EnrollSection() {
  return (
    <section
      id="enroll"
      aria-labelledby="enroll-heading"
      className="relative bg-black pb-[clamp(40px,5.83vw,112px)]"
    >
      <SectionPattern variant="enroll" />
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5">
        <div className="mx-auto w-full max-w-[928px]">
          <h2 id="enroll-heading" data-reveal className="font-display course-display text-gold uppercase">
            <span
              aria-hidden="true"
              className="-ml-[clamp(0px,4.06vw,78px)] block font-script text-[clamp(34px,2.5425vw,48.75px)] leading-[1.1] text-white normal-case"
            >
              Ready to
            </span>
            ENROLL NOW IN{" "}
            <br />
            LEVEL UP ENGLISH COURSE
          </h2>

          {/* Heading → form gap: restored to the mockup's own 80px @1920 after
              Boss said his request had been about a different gap ('দুঃখিত আমি ভুল
              বলেছিলাম') — the mockup's "fifth section.png" sets this gap, so it is
              back to clamp(30px, 4.19vw, 80px) (~91px ink-to-ink @1920). */}
          <div data-reveal className="mt-[clamp(30px,4.19vw,80px)] [--reveal-delay:120ms]">
            <EnrollForm />
          </div>
        </div>
      </div>
    </section>
  );
}
