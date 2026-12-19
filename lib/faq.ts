import { siteConfig } from "@/lib/siteConfig";

/**
 * FAQ content — "Website sections./Sixth section.png" (section 6, id="#faq").
 *
 * Both tabs are filled from the client's own copy (Boss, Dec 2026). Answers are
 * plain strings; a line starting with "- " renders as a bullet, every other
 * line as its own paragraph (see FaqPanel). Nothing here is invented.
 */

export type FaqItem = {
  question: string;
  /** `null` = the client has not supplied this answer yet → rendered as a marked TODO. */
  answer: string | null;
};

export type FaqTab = {
  id: string;
  label: string;
  items: FaqItem[];
};

/** Rendered verbatim inside an opened row whose answer is missing. */
export const FAQ_TODO_ANSWER = "TODO(client): this answer has not been supplied yet.";

/** Kept for the type's sake — both tabs are supplied now. */
export const FAQ_TODO_QUESTIONS = "TODO(client): the questions for this tab have not been supplied yet.";

export const faqTabs: FaqTab[] = [
  {
    id: "this-course",
    label: "Course Details",
    items: [
      {
        question: "What will I learn from this course?",
        answer: [
          "- Master American pronunciation: Learn its rules, patterns, and subtle details.",
          "- Put pronunciation into practice: Apply it to both reading and speaking.",
          "- Improve your listening skills: Train your ears with real-life native English.",
          "- Speak with confidence: Learn conversations and speech practice.",
          "- Learn to catch the fish: Discover how to keep improving your English without depending on a specific course or teacher.",
        ].join("\n"),
      },
      {
        question: "When does the course start?",
        answer: "On January 3, 2027, at 9:00 PM.",
      },
      {
        question: "How much is the course fee?",
        answer: "The regular fee is 5,000 BDT. Now only 2,900 BDT.",
      },
      {
        question: "Where are you located?",
        answer: "We operate entirely online and do not have a physical location.",
      },
      {
        question: "How long is the course?",
        answer: "The course duration is 1 month.",
      },
      {
        question: "How many days a week are classes held?",
        answer: "Four days a week: Sunday through Wednesday.",
      },
      {
        question: "What time are the classes?",
        answer: "Classes run from 9:00 PM to 10:30 PM (GMT+6).",
      },
      {
        question: "Which platform do you use for classes?",
        answer:
          "All classes are held on Discord. It's an app like Messenger, available on Google Play Store. Join now to speed things up!",
      },
    ],
  },
  {
    id: "zero-to-one",
    label: "Related Questions",
    items: [
      {
        question: "Do you provide class recordings?",
        answer:
          "We don't provide class recordings, but we do provide high-quality audio materials to support your learning.",
      },
      {
        question: "Is there any discount?",
        answer:
          "Of course! Original fee: 5,000 BDT. Discounted fee: 2,900 BDT. You save: 2,100 BDT (42%).",
      },
      {
        question: "Will I receive a certificate?",
        answer: "We don't offer certificates at the moment. Your skills will be your best certificates.",
      },
      {
        question: "Can I pay the course fee in installments?",
        answer: "Yes, but only in special circumstances. Please call us to discuss the available options.",
      },
      {
        question: "Which platform do you use for classes?",
        answer: "All our classes are held on Discord. It's an app like Messenger, available on Google Play Store.",
      },
      {
        question: "What level of English do I need to join the course?",
        answer:
          "You should have a good foundation in English, including basic reading, listening, and speaking skills. Not sure whether you're qualified? Give us a call, and we'll help you decide.",
      },
      {
        question: "Can I continue the course after the first month?",
        answer:
          "Of course! You can continue for another month by paying the same course fee and following the same rules. However, continuation depends on your commitment and participation during the first month.",
      },
    ],
  },
];

/** Row the design shows expanded (0-based, per tab). */
export const faqDefaultOpen: Record<string, number | null> = {
  "this-course": 0,
  "zero-to-one": 0,
};

/** The small white card at the panel's bottom-left. */
export const faqCard = {
  heading: "Got more questions?",
  body: "Contact us anytime. We’re here to address your questions and curiosities.",
  cta: { label: "Ask Us", href: siteConfig.whatsappUrl },
};
