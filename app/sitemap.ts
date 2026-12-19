import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

/** Only the one public page exists; the API routes are not content. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
