/**
 * Decorative section background — one engraving language for the whole page.
 *
 * The site's sections are flat black, so each black section carries a
 * full-bleed `aria-hidden` layer of fine gold hairlines behind its content:
 * two concentric-ring systems whose centres sit a little apart (they beat
 * against each other into soft rosettes, like the engraved guilloche on a
 * certificate), an optional fan of hairline rays, and a barely-there radial
 * glow. Only the composition changes per section (ring spacing, centre,
 * whether rays are on) — the vocabulary never does, so the page reads as one
 * design system rather than a set of unrelated effects.
 *
 * Artwork rules (see also the `.bgp` block in globals.css):
 *   - the layer is `absolute inset-0`, `overflow:hidden`, pointer-events off,
 *     and paints BELOW the section's content (every content wrapper carries
 *     `relative z-10`);
 *   - only `transform` / `opacity` animate, and only while the layer is on
 *     screen: ScrollReveal.tsx flips `data-bgp-run` on this element through
 *     its own observer, so seven idle layers cost nothing;
 *   - both ends fade into the black with a length-clamped mask, so adjacent
 *     sections still join without a visible seam;
 *   - `prefers-reduced-motion` stops the motion but keeps the pattern.
 *
 * The hero stays untouched — its background is the client's video.
 */

export type SectionPatternVariant =
  | "course"
  | "details"
  | "watch"
  | "enroll"
  | "faq"
  | "reviews"
  | "about"
  | "footer";

export default function SectionPattern({ variant }: { variant: SectionPatternVariant }) {
  return (
    <div
      aria-hidden="true"
      data-bgp=""
      data-bgp-run="false"
      className={`bgp bgp-${variant}`}
    />
  );
}
