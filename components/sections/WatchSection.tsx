import Image from "next/image";
import type { CSSProperties } from "react";

import SectionPattern from "@/components/SectionPattern";
import { watchRows, type WatchVideo } from "@/lib/watchRows";

/**
 * Section 4 — "Watch more to make an informed decision" (id="#watch").
 *
 * Layout follows "Website sections./fourth section.png":
 *   - script "Watch more to" overlapping the gold heading "MAKE AN /
 *     INFORMED DECISION" (the mockup's typo "DECITION" is fixed)
 *   - three full-width rows separated by thin dark-gold dividers; each row is
 *     [gold circle icon] [label] [two 16:9 video thumbnails] [↗ arrow]
 *
 * The video thumbnails in the mockup are placeholders that are not in
 * `03. Icons` / `02. Images`, so they are rendered as flat grey 16:9 boxes
 * (never cropped from the screenshot). Their links, and the ↗ playlist links,
 * come from `lib/watchRows.ts` and become real anchors as soon as the client
 * supplies the URLs.
 *
 * Icons: presentation.png + star.png are the client's own files; the play
 * glyph for "Class Records" is an inline SVG (no plain play icon exists in the
 * icon set) and the ↗ arrow is the client's right-down.png used as a gold mask
 * (rotated to point up-right), so no glyph is redrawn.
 *
 * HOVER EXPANSION (desktop / md+, Boss Dec 2026: 'প্রতিটার উপর হোভার করলে
 * ভিডিওগুলো মাঝখানে চলে আসবে এবং স্কেল আপ করবে। এবং ডান পাশে স্মুথলি ডিটেইল
 * চলে আসবে। এবং একটা বাটন থাকবে। ওয়াচ নাউ ইত্যাদি এরকম নামে … সেকশনটাও
 * স্মুথভাবে একটু বড় হয়ে যাবে। অর্থাৎ উচ্চতা বেড়ে যাবে'):
 *   - ONE layout, every width animating together, so nothing jumps: the row's
 *     right padding collapses to 0, the label steps down to a small caption,
 *     the two thumbnails grow from clamp(120px,11.1vw,213px) to
 *     clamp(200px,17.8vw,341px) (their 16:9 height follows, which is what makes
 *     the row — and the section — grow smoothly), and a details column slides
 *     in from the right edge.
 *   - The details column carries the row's label as a small gold caption, a
 *     factual "2 videos" line, and the Watch Now button; the in-row label fades
 *     out as the caption arrives (so the same words are never shown twice),
 *     and it stays in the DOM for screen readers while the caption is
 *     aria-hidden. Nothing about this section's copy is invented.
 *   - The button links to the playlist (or the first video) once the client's
 *     URLs exist; until then it renders as an aria-disabled button — a visible,
 *     honest placeholder rather than an invented link.
 *   - `invisible` (not just opacity) while collapsed, so the hidden button is
 *     not reachable by keyboard; mobile keeps the plain row (the details column
 *     is md+ only, and touch has no hover).
 *   - The glide is slow and EVEN (1000ms, ease-in-out): Boss asked for slower
 *     ('আরো ধীরে ধীরে ভিডিওটা মাঝখানে আসবে এবং বড় হবে'), then reported that the row
 *     still "হঠাৎ করে মাঝখানে চলে আসছে এবং তারপর ধীরে ধীরে বড় হচ্ছে" — the old
 *     ease-out covered ~70% of the travel in the first 200ms. An ease-in-out ramp
 *     makes it travel as it grows, from the first frame.
 *   - The label reserves room for the details panel by giving up its share of the
 *     row — and that MUST be animated through flex-grow/flex-basis, never
 *     max-width: `max-width: none -> 220px` is not interpolable, so the browser
 *     snapped the label's box in one frame and the videos jumped 150px sideways
 *     before settling ('এখনো হঠাৎ মাঝখানে চলে আসছে'). flex-grow (1 -> 0) and
 *     flex-basis (0% -> clamp) both interpolate, so the row travels evenly.
 *   - The ↗ playlist arrow stays on screen and, once the row is expanded, ROTATES
 *     from its 45° up-right pose to flat →, pointing at the details panel ('জিরো
 *     ডিগ্রী অ্যাঙ্গেলের রোটেট করবে এবং ডান পাশের ডিটেইলের দিকে পয়েন্ট করা থাকবে');
 *     its right margin shrinks to the clearance the details panel needs.
 */

const CTA_LABEL = "Watch Now";

/* Slow at BOTH ends: with the site's ease-out curve the row covered ~70% of its
 * travel in the first 200ms, which Boss read as "হঠাৎ করে মাঝখানে চলে আসছে এবং
 * তারপর ধীরে ধীরে বড় হচ্ছে" — an expansion that travels as it grows wants an
 * even ramp (ease-in-out), not an ease-out. */
const EASE = "ease-[cubic-bezier(0.4,0,0.2,1)]";

function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[46%] w-[46%] fill-black">
      <path d="M7.5 4.8v14.4L19.2 12 7.5 4.8Z" />
    </svg>
  );
}

function ArrowGlyph() {
  return (
    <span
      aria-hidden="true"
      className="block size-full scale-y-[-1] bg-gold [mask-image:url('/icons/right-down.png')] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain] [-webkit-mask-image:url('/icons/right-down.png')] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain]"
    />
  );
}

/** Where the hover details' button points: the playlist, else the first video. */
function rowTarget(row: { playlistUrl: string; videos: WatchVideo[] }): string {
  return row.playlistUrl || row.videos.find((v) => v.url)?.url || "";
}

function Thumbnail({
  video,
  label,
  index,
}: {
  video: WatchVideo;
  label: string;
  index: number;
}) {
  const box = (
    <span
      data-reveal="photo"
      className={`watch-thumb block aspect-video w-full overflow-hidden rounded-[clamp(4px,0.42vw,8px)] bg-[#4f4f4f] md:w-[clamp(120px,11.1vw,213px)] md:group-hover:w-[clamp(190px,15.1vw,290px)]`}
    >
      {video.thumb ? (
        <Image
          src={video.thumb}
          alt=""
          width={1280}
          height={720}
          sizes="(min-width: 768px) 341px, 45vw"
          className="h-full w-full object-cover"
        />
      ) : null}
    </span>
  );

  if (!video.url) {
    return <span className="block flex-1 md:flex-none">{box}</span>;
  }

  return (
    <a
      href={video.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} — video ${index} (opens on YouTube)`}
      className="block flex-1 md:flex-none"
    >
      {box}
    </a>
  );
}

export default function WatchSection() {
  return (
    <section
      id="watch"
      aria-labelledby="watch-heading"
      className="relative bg-black pb-[clamp(60px,8.28vw,159px)]"
    >
      <SectionPattern variant="watch" />
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5">
        <h2 id="watch-heading" data-reveal className="font-display course-display text-gold uppercase">
          <span
            aria-hidden="true"
            className="font-script course-script block text-white normal-case"
          >
            Watch more to
          </span>
          MAKE AN{" "}
          <br />
          INFORMED DECISION
        </h2>

        <ul className="mt-[clamp(24px,2.34vw,45px)]">
          {watchRows.map((row, index) => {
            const target = rowTarget(row);
            return (
              <li
                key={row.label}
                data-reveal
                style={{ "--reveal-delay": `${index * 90}ms` } as CSSProperties}
                className="group border-b border-gold/40 transition-colors duration-200 hover:bg-white/3"
              >
                <div
                  className={`relative flex flex-wrap items-center gap-x-[clamp(20px,3.13vw,60px)] gap-y-[clamp(16px,2.24vw,30px)] py-[clamp(28px,3.02vw,58px)] duration-[1000ms] motion-reduce:transition-none ${EASE} md:pr-[clamp(0px,6.2vw,119px)] md:transition-[padding] md:group-hover:pr-0`}
                >
                  {/* Gold circular icon */}
                  <span className="order-1 grid size-[clamp(46px,4.01vw,77px)] shrink-0 place-items-center rounded-full bg-gold md:-ml-[clamp(4px,0.885vw,17px)]">
                    {row.icon === "inline-play" ? (
                      <PlayGlyph />
                    ) : (
                      <Image
                        src={row.icon}
                        alt=""
                        width={512}
                        height={512}
                        className="h-[52%] w-[52%] object-contain"
                      />
                    )}
                  </span>

                  {/* Label — steps back to a small caption while the row expands */}
                  <span
                    className={`order-2 flex-1 overflow-hidden font-body text-[clamp(20px,1.6425vw,31.5px)] leading-none text-white duration-[1000ms] motion-reduce:transition-none ${EASE} md:whitespace-nowrap md:text-ellipsis md:transition-[flex-grow,flex-basis,font-size,color,opacity] md:group-hover:shrink-0 md:group-hover:grow-0 md:group-hover:basis-[clamp(200px,11.5vw,220px)] md:group-hover:text-[clamp(17px,0.8625vw,16.5px)] md:group-hover:opacity-0`}
                  >
                    {row.label}
                  </span>

                  {/* Two 16:9 thumbnails — scale up (and the row grows with them).
                      `md:mx-auto` is what makes them land in the middle: while the
                      label is flex-1 it eats all the free space, so the auto
                      margins resolve to 0 and the row keeps the mockup's layout;
                      once the label caps itself on hover the free space appears
                      and the two videos centre themselves in it. */}
                  <div className="order-4 flex w-full gap-[clamp(12px,2.26vw,27px)] md:order-3 md:mx-auto md:w-auto">
                    {row.videos.map((video, i) => (
                      <Thumbnail key={i} video={video} label={row.label} index={i + 1} />
                    ))}
                  </div>

                  {/* ↗ arrow → playlist (clears the hover details panel) */}
                  {row.playlistUrl ? (
                    <a
                      href={row.playlistUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${row.label} — watch the full playlist (opens on YouTube)`}
                      className="order-3 size-[clamp(20px,1.46vw,28px)] shrink-0 transition-transform duration-200 md:order-4 md:ml-[clamp(0px,1.82vw,35px)] md:duration-[1000ms] md:transition-[transform,margin,rotate] md:ease-[cubic-bezier(0.4,0,0.2,1)] md:group-hover:mr-[clamp(190px,13vw,250px)] md:group-hover:rotate-45"
                    >
                      <ArrowGlyph />
                    </a>
                  ) : (
                    <span className="order-3 size-[clamp(20px,1.46vw,28px)] shrink-0 transition-transform duration-200 md:order-4 md:ml-[clamp(0px,1.82vw,35px)] md:duration-[1000ms] md:transition-[transform,margin,rotate] md:ease-[cubic-bezier(0.4,0,0.2,1)] md:group-hover:mr-[clamp(190px,13vw,250px)] md:group-hover:rotate-45">
                      <ArrowGlyph />
                    </span>
                  )}

                  {/* Hover details + Watch Now — slides in from the right (md+).
                      Absolutely positioned so it takes no flow space at rest
                      (a 0-width flex item would still eat the row's gap and
                      pull the thumbnails 60px left of the mockup). */}
                  <div
                    data-watch-details
                    className="pointer-events-none hidden overflow-hidden duration-[1000ms] motion-reduce:transition-none md:invisible md:absolute md:top-1/2 md:right-0 md:block md:w-[clamp(170px,12vw,230px)] md:-translate-y-1/2 md:transition-[visibility] md:group-hover:visible md:group-hover:pointer-events-auto"
                  >
                    <div
                      className={`translate-x-6 opacity-0 duration-[1000ms] delay-[200ms] motion-reduce:transition-none ${EASE} md:transition-[opacity,transform] md:group-hover:translate-x-0 md:group-hover:opacity-100`}
                    >
                      <span
                        aria-hidden="true"
                        className="block font-body text-[clamp(12px,0.5475vw,10.5px)] tracking-[0.16em] text-gold/80 uppercase"
                      >
                        {row.label}
                      </span>
                      <span className="mt-[clamp(6px,0.63vw,12px)] block font-body text-[clamp(13px,0.6225vw,12px)] leading-snug text-white/60">
                        {row.videos.length} videos
                      </span>
                      {target ? (
                        <a
                          href={target}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-[clamp(12px,1.25vw,24px)] inline-flex h-[clamp(34px,2.4vw,46px)] items-center justify-center rounded-full bg-gold px-[clamp(16px,1.88vw,36px)] font-body text-[clamp(13px,0.78vw,15px)] font-medium text-charcoal transition-colors hover:bg-gold-deep"
                        >
                          {CTA_LABEL}
                        </a>
                      ) : (
                        <button
                          type="button"
                          aria-disabled="true"
                          title="The client's YouTube links are not in yet — this becomes a real link when they are."
                          className="mt-[clamp(12px,1.25vw,24px)] inline-flex h-[clamp(34px,2.4vw,46px)] cursor-default items-center justify-center rounded-full bg-gold px-[clamp(16px,1.88vw,36px)] font-body text-[clamp(13px,0.78vw,15px)] font-medium text-charcoal opacity-90"
                        >
                          {CTA_LABEL}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
