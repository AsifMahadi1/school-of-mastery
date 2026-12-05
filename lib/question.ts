import { z } from "zod";

import { normalizePhone, phoneRegex } from "@/lib/enrollment";

/**
 * "Ask Us" — the small question form in the FAQ panel's card.
 *
 * The SAME schema is used by the client (components/AskUsForm.tsx, for inline
 * errors) and by the API route (app/api/ask/route.ts), so the two can never
 * drift apart. The phone rule is the enrollment form's own rule, imported, so a
 * number that is accepted there is accepted here too.
 *
 * Rows land in a `Questions` tab of the same spreadsheet the enrollments go to,
 * written by google-apps-script/Code.gs (action: "question").
 */

export const questionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(80, "That name is too long."),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine((v) => phoneRegex.test(v), {
      message: "Enter a valid Bangladeshi number, e.g. 01342622626 or +8801342226242.",
    }),
  question: z
    .string()
    .trim()
    .min(5, "Please write your question.")
    .max(600, "That question is too long — please keep it under 600 characters."),
});

export type QuestionInput = z.infer<typeof questionSchema>;

/** Client-side field list, so labels/placeholders live in one place. */
export const askFields = {
  name: { label: "Your Name", placeholder: "Abdur Rahman" },
  phone: { label: "Phone Number", placeholder: "+8801 3422 26242" },
  question: { label: "Your Question", placeholder: "Ask anything about the course…" },
} as const;
