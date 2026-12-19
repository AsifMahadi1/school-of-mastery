/**
 * Section 4 (#watch) data — the three rows of "Watch more to make an informed
 * decision".
 *
 * The playlist links are in (see the docblock on `watchRows`), but no
 * individual video link is: every video in those playlists is currently
 * unavailable to a public visitor. `thumb` and `url` therefore stay empty
 * on purpose — never invent video links.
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
 * The client's three playlists (Dec 2026, "THE SCHOOL OF MASTERY" channel).
 *
 * As of this commit **every video in all three playlists is unavailable to a
 * signed-out viewer** — the playlist pages say "No videos in this playlist
 * yet" / "N unavailable videos are hidden", and the RSS feeds return 0 entries
 * — so no `thumb`/`url` can be filled: Boss's rule is "if there are no videos,
 * leave the space empty and tell me". The counts below are what YouTube shows
 * for each playlist (3 / 2 / 5). Once sir makes the videos public or unlisted
 * (unlisted plays fine inside a playlist), drop the YouTube thumbnail
 * (`https://i.ytimg.com/vi/<id>/hqdefault.jpg`) and the watch URL in and the
 * slots become real cards.
 */
export const watchRows: WatchRow[] = [
  {
    label: "Class Records",
    icon: "inline-play",
    videos: [
      { thumb: "", url: "" },
      { thumb: "", url: "" },
    ],
    // https://www.youtube.com/playlist?list=PLYfSZVTV00aU
    playlistUrl: "https://www.youtube.com/playlist?list=PLYfSZVTV00aU",
    videoCount: 3,
  },
  {
    label: "Students' Performance",
    icon: "/icons/presentation.png",
    videos: [
      { thumb: "", url: "" },
      { thumb: "", url: "" },
    ],
    // https://www.youtube.com/playlist?list=PLeZYyZRSo91E
    playlistUrl: "https://www.youtube.com/playlist?list=PLeZYyZRSo91E",
    videoCount: 2,
  },
  {
    label: "Students' Review",
    icon: "/icons/star.png",
    videos: [
      { thumb: "", url: "" },
      { thumb: "", url: "" },
    ],
    // https://www.youtube.com/playlist?list=PLNhsqfw8q4ak
    playlistUrl: "https://www.youtube.com/playlist?list=PLNhsqfw8q4ak",
    videoCount: 5,
  },
];
