import EnrollForm from "@/components/EnrollForm";

/**
 * Section 5 — enrollment (id="#enroll").
 *
 * Layout follows "Website sections./fifth section.png": the script "Ready to"
 * hanging just left of the gold two-line heading, then the light-grey
 * enrollment card. Both are centred as one 928px column, so the heading lines
 * up with the card's left edge exactly like the design.
 */
export default function EnrollSection() {
  return (
    <section
      id="enroll"
      aria-labelledby="enroll-heading"
      className="relative bg-black pb-[clamp(60px,12.86vw,247px)]"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5">
        <div className="mx-auto w-full max-w-[928px]">
          <h2 id="enroll-heading" data-reveal className="font-display course-display text-gold uppercase">
            <span
              aria-hidden="true"
              className="-ml-[clamp(0px,4.06vw,78px)] block font-script text-[clamp(34px,3.39vw,65px)] leading-[1.1] text-white normal-case"
            >
              Ready to
            </span>
            ENROLL NOW IN{" "}
            <br />
            LEVEL UP ENGLISH COURSE
          </h2>

          {/* Heading → form gap: this single wrapper margin is the only knob.
              It started at 80px @1920 (the mockup's own gap, ~91px ink-to-ink);
              Boss asked for less (Dec 2026: 'ENROLL NOW IN LEVEL UP ENGLISH
              COURSE এই সেকশন ও ফর্মের মাঝের জায়গা আরেকটু কমাতে হবে'), so it is
              now clamp(22px, 2.92vw, 56px) — gap ≈67px @1920, ≈50px @1440. */}
          <div data-reveal className="mt-[clamp(22px,2.92vw,56px)] [--reveal-delay:120ms]">
            <EnrollForm />
          </div>
        </div>
      </div>
    </section>
  );
}
