/**
 * Instructor-wide content — "Website sections./Eighth and last season.png"
 * (section 8 = About + footer).
 *
 * All three About tabs carry the client's own copy (Boss, Dec 2026).
 */

export type AboutTab = {
  id: string;
  label: string;
  paragraphs: string[];
};

/** Rendered verbatim inside a tab whose copy the client has not supplied. */
export const ABOUT_TODO = "TODO(client): this tab's content has not been supplied yet.";

export const aboutTabs: AboutTab[] = [
  {
    id: "education",
    label: "Education",
    paragraphs: [
      "Alongside my formal education, I developed a passion for learning English. I turned it into mastery through seven dedicated years of focused study in listening, speaking, reading, writing, and pronunciation.",
      "I’ve taken courses from native American English teachers online on pronunciation, accent and overall English language proficiency. It’s nearly been a decade—I’m still learning every day.",
    ],
  },
  {
    id: "experience",
    label: "Experience",
    paragraphs: [
      "I’ve been teaching English with American pronunciation since 2021 in different institutes across Bangladesh. Besides, I’ve run many courses, both online and offline, to help learners master the English language. Many of my students have become English teachers themselves.",
      "Bengali learners struggle to produce native-like pronunciation. I’ve inspired countless students to pay close attention to their pronunciation. Today, my students get compliments on their native-like accent.",
    ],
  },
  {
    id: "future-plan",
    label: "Passion & Plan",
    paragraphs: [
      "American English fascinates me. I’ve worked really hard to master it. I’m still learning and improving. I love learning English, speaking it, teaching it, and spending time with it. **I’m simply a huge fan of the English language!**",
      "I read English books. Psychology and philosophy are my favorite genres.",
      "I also do voice art. After getting a lot of compliments on my voice, I took courses, worked on my pronunciation, articulation, and vocal techniques, and gradually became a professional voice artist.",
      "**My mission** is to ensure every English learner develops clear, confident speech from the start.",
    ],
  },
];
