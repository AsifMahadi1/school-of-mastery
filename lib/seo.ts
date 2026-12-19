/**
 * SEO-only facts for the site (metadata, structured data, robots/sitemap).
 *
 * Nothing here renders as visible copy: the page's design and text are
 * untouched. Every claim below already exists elsewhere on the site or on the
 * client's own YouTube channel — never add a fact the client has not stated.
 *
 * Boss (Dec 2026): "SEO optimisation … বিশেষভাবে স্যারের নামটা" — the instructor's
 * name is the term the site should rank for, so it is in the title, the
 * description, the Open Graph tags and a Person node in the JSON-LD graph.
 */

import { siteConfig } from "@/lib/siteConfig";

/** Canonical origin. Change here only if the site moves to the client's own domain. */
export const SITE_URL = "https://mastery.asiflab.qzz.io";

/**
 * The instructor. Name/handle verified against his own channel
 * (https://www.youtube.com/@mohammad.ali.siddiki → "Mohammad Ali Siddiki");
 * everything else is restated from the site's About copy.
 */
export const instructor = {
  name: "Mohammad Ali Siddiki",
  jobTitle: "English Language Teacher",
  /** One line, from the About tab: teaching English with American pronunciation. */
  description:
    "English teacher and founder of The School of Mastery, teaching English with American pronunciation since 2021.",
  /** The instructor's own channel — the only profile of his we can verify. */
  youtube: "https://www.youtube.com/@mohammad.ali.siddiki",
  image: `${SITE_URL}/images/about-me.png`,
} as const;

/** Profile URLs used by both the Organization and the Person node. */
export const organizationSameAs = [
  "https://www.facebook.com/theschoolofmastery",
  "https://www.youtube.com/@theschoolofmastery.academy",
  "https://discord.gg/4sfVDyxgU",
  instructor.youtube,
] as const;

/** Search-facing title: the instructor's name first, the brand after it. */
export const SEO_TITLE = `${instructor.name} | English Course — The School of Mastery`;

/** ~155 characters, the name repeated naturally once more. */
export const SEO_DESCRIPTION =
  "Learn English with Mohammad Ali Siddiki at The School of Mastery — an American-pronunciation English course covering speaking, listening, reading and pronunciation.";

/** Only terms the page actually talks about; no invented exams or guarantees. */
export const SEO_KEYWORDS = [
  "Mohammad Ali Siddiki",
  "The School of Mastery",
  "English teacher in Bangladesh",
  "American pronunciation course",
  "English speaking course",
  "English pronunciation course",
  "learn English Bangladesh",
  "English course online",
];

/**
 * schema.org graph for the single home page: the organization, the instructor
 * and the course. Rendered as one <script type="application/ld+json"> in the
 * layout, so search engines and AI answers can attribute the page to a person.
 */
export function structuredData() {
  const organization = {
    "@type": "EducationalOrganization",
    "@id": `${SITE_URL}/#organization`,
    name: "The School of Mastery",
    alternateName: "School of Mastery",
    url: SITE_URL,
    logo: `${SITE_URL}/images/hero-logo.png`,
    image: instructor.image,
    description:
      "An English course by Mohammad Ali Siddiki that teaches American pronunciation, speaking, listening and reading.",
    email: siteConfig.email,
    telephone: siteConfig.phone.replace(/\s/g, ""),
    founder: { "@id": `${SITE_URL}/#instructor` },
    sameAs: organizationSameAs.filter((url) => !url.includes("youtube.com/@mohammad")),
  };

  const person = {
    "@type": "Person",
    "@id": `${SITE_URL}/#instructor`,
    name: instructor.name,
    jobTitle: instructor.jobTitle,
    description: instructor.description,
    image: instructor.image,
    url: `${SITE_URL}/#about`,
    worksFor: { "@id": `${SITE_URL}/#organization` },
    knowsLanguage: ["en", "bn"],
    sameAs: [instructor.youtube],
  };

  const course = {
    "@type": "Course",
    "@id": `${SITE_URL}/#course`,
    name: "The School of Mastery — English Course",
    description:
      "An English course covering pronunciation (American accent), reading, speaking and listening, with class recordings, student performance and student review videos.",
    url: `${SITE_URL}/#course`,
    inLanguage: "en",
    provider: { "@id": `${SITE_URL}/#organization` },
    instructor: { "@id": `${SITE_URL}/#instructor` },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
    },
  };

  const website = {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: "The School of Mastery",
    inLanguage: "en",
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  return {
    "@context": "https://schema.org",
    "@graph": [website, organization, person, course],
  };
}

export default structuredData;
