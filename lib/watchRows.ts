/**
 * Section 4 (#watch) data — the three rows of "Watch more to make an informed
 * decision".
 *
 * Video links ARE in now (Boss, Dec 2026 — the client made the playlist videos
 * public), so each row's two slots are real thumbnails opening the video on
 * YouTube. Never invent an id or a title: everything comes from the channel.
 *
 *   thumb: ""  -> a flat grey 16:9 placeholder box is rendered
 *   url:   ""  -> the thumbnail is rendered as a non-interactive box (no link)
 *   playlistUrl: "" -> the ↗ arrow is rendered as a plain icon (no link)
 *
 * Fill in the three strings per entry and the element becomes a real link
 * (thumbnails + arrow open in a new tab with rel="noopener noreferrer").
 */

export type WatchVideo = {
  /** YouTube thumbnail image URL. Empty = grey placeholder. */
  thumb: string;
  /** YouTube video URL. Empty = not a link yet. */
  url: string;
};

export type WatchRow = {
  label: string;
  /** Icon inside the gold circle. "inline-play" = the inline play glyph (the icon set has no plain play icon). */
  icon: string;
  videos: [WatchVideo, WatchVideo];
  /** YouTube playlist URL opened by the ↗ arrow. */
  playlistUrl: string;
  /**
   * How many videos the playlist holds, as YouTube's own playlist header
   * reports it. Falls back to `videos.length` when absent — the two thumbnail
   * slots are not a video count and must not be presented as one.
   */
  videoCount?: number;
};

/**
 * The client's three playlists (THE SCHOOL OF MASTERY channel). Boss, Dec 2026:
 * "প্লেলিস্ট গুলো বসানো আছে সেগুলোর ভিডিওগুলো পাবলিক করা হয়েছে। ভিডিওগুলো জায়গা
 * মতো বসিয়ে দাও".
 *
 * Every id below was read from the playlist's own RSS feed
 * (`youtube.com/feeds/videos.xml?playlist_id=<id>`) and confirmed playable with
 * oEmbed — public videos on the client's channel, never invented. The row shows
 * the playlist's first two uploads (the mockup's two slots); the ↗ arrow and the
 * hover panel open the playlist itself.
 *
 * Thumbnails are YouTube's `hq720.jpg` (1280×720, true 16:9 — `hqdefault` is 4:3
 * with black bars). `videoCount` is what the playlist currently exposes publicly.
 */
export const watchRows: WatchRow[] = [
  {
    label: "Class Records",
    icon: "inline-play",
    videos: [
      {
        thumb: "https://i.ytimg.com/vi/VsHTWw1UVCE/hq720.jpg",
        url: "https://www.youtube.com/watch?v=VsHTWw1UVCE",
      },
      {
        thumb: "https://i.ytimg.com/vi/FGuKoooXTYU/hq720.jpg",
        url: "https://www.youtube.com/watch?v=FGuKoooXTYU",
      },
    ],
    // https://www.youtube.com/playlist?list=PLYfSZVTV00aU
    playlistUrl: "https://www.youtube.com/playlist?list=PLYfSZVTV00aU",
    videoCount: 3,
  },
  {
    label: "Students' Performance",
    icon: "/icons/presentation.png",
    videos: [
      {
        thumb: "https://i.ytimg.com/vi/U_k0omWx_o4/hq720.jpg",
        url: "https://www.youtube.com/watch?v=U_k0omWx_o4",
      },
      {
        thumb: "https://i.ytimg.com/vi/98NLyIoX2yQ/hq720.jpg",
        url: "https://www.youtube.com/watch?v=98NLyIoX2yQ",
      },
    ],
    // https://www.youtube.com/playlist?list=PLeZYyZRSo91E
    playlistUrl: "https://www.youtube.com/playlist?list=PLeZYyZRSo91E",
    videoCount: 2,
  },
  {
    label: "Students' Review",
    icon: "/icons/star.png",
    videos: [
      {
        thumb: "https://i.ytimg.com/vi/XHFirX07wMY/hq720.jpg",
        url: "https://www.youtube.com/watch?v=XHFirX07wMY",
      },
      {
        thumb: "https://i.ytimg.com/vi/VSDSVKOuzsI/hq720.jpg",
        url: "https://www.youtube.com/watch?v=VSDSVKOuzsI",
      },
    ],
    // https://www.youtube.com/playlist?list=PLNhsqfw8q4ak
    playlistUrl: "https://www.youtube.com/playlist?list=PLNhsqfw8q4ak",
    videoCount: 3,
  },
];
