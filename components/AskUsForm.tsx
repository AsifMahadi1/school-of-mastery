"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { askFields, questionSchema } from "@/lib/question";

/**
 * "Ask Us" — the question form inside the floating "Got more questions?" card
 * (components/AskUsCard.tsx), revealed when the visitor clicks "Ask Us".
 *
 * Boss (Dec 2026): 'ask us নামের একটা div আছে, এখানে নাম এবং ফোন নম্বর দিয়ে যে
 * কেউ যেকোনো কিছু জিজ্ঞাসা করতে পারবে, প্রশ্নগুলো যেন শিটের মধ্যে পাওয়া যায়.'
 * So the card's WhatsApp button is replaced by this form: name + phone +
 * question, posted to /api/ask, which appends a row to the `Questions` tab of
 * the teacher's spreadsheet (google-apps-script/Code.gs, action "question").
 *
 * It validates with the SAME zod schema the route uses (lib/question.ts), keeps
 * the enroll form's conventions (per-field errors, one form-level error, a
 * disabled button while sending, a confirmation state instead of the form), and
 * inherits the card's own type scale so nothing here looks out of place.
 * No copy is invented beyond the form's own labels and status lines; the field
 * labels are the accessible names (the card is small, so placeholders carry the
 * examples exactly like the mockup's form card does).
 */

type Values = { name: string; phone: string; question: string };
type Errors = Partial<Record<keyof Values, string>>;

const EMPTY: Values = { name: "", phone: "", question: "" };

/** The card's own text scale, one step up so the fields do not read as cramped. */
const fieldText = "font-body text-[clamp(14px,0.78vw,15px)] leading-[clamp(20px,1.09vw,21px)]";
const fieldBox =
  "w-full rounded-[clamp(10px,0.62vw,12px)] border border-[#dcdcdc] bg-white px-[clamp(10px,0.78vw,15px)] py-[clamp(8px,0.52vw,10px)] text-left text-ink outline-none placeholder:text-[#9c9c9c] focus-visible:border-gold-deep focus-visible:ring-2 focus-visible:ring-gold-deep/40";

export default function AskUsForm({ open }: { open: boolean }) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  // A fresh form each time the card is opened (the confirmation of the previous
  // question must not greet the next visitor).
  useEffect(() => {
    if (open) return;
    setValues(EMPTY);
    setErrors({});
    setFormError(null);
    setDone(false);
  }, [open]);

  if (!open) return null;

  function update(key: keyof Values, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }

  function focusFirstError(next: Errors) {
    const order: (keyof Values)[] = ["name", "phone", "question"];
    const first = order.find((key) => next[key]);
    if (!first) return;
    formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = questionSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Values | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }

    setErrors({});
    setSending(true);
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; field?: string | null }
        | null;

      if (!response.ok || !data?.ok) {
        const message = data?.error ?? "Something went wrong. Please try again in a moment.";
        if (data?.field && data.field in EMPTY) {
          const nextErrors = { [data.field]: message } as Errors;
          setErrors(nextErrors);
          focusFirstError(nextErrors);
        } else {
          setFormError(message);
        }
        return;
      }

      setDone(true);
    } catch {
      setFormError("We couldn't reach the server — please check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <p
        role="status"
        className={`mt-[clamp(14px,1.2vw,23px)] ${fieldText} font-medium text-ink`}
      >
        Thanks — your question is with sir. We&apos;ll get back to you soon.
      </p>
    );
  }

  return (
    <form
      id="ask-us-form"
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="mt-[clamp(14px,1.2vw,23px)] flex flex-col gap-[clamp(8px,0.6vw,11px)] text-left"
    >
      <label className="sr-only" htmlFor="ask-name">
        {askFields.name.label}
      </label>
      <input
        id="ask-name"
        name="name"
        type="text"
        autoComplete="name"
        placeholder={askFields.name.placeholder}
        value={values.name}
        onChange={(event) => update("name", event.target.value)}
        aria-invalid={errors.name ? true : undefined}
        className={fieldBox}
      />
      {errors.name ? (
        <p role="alert" className="font-body text-[clamp(12px,0.56vw,11px)] text-[#ec1c24]">
          {errors.name}
        </p>
      ) : null}

      <label className="sr-only" htmlFor="ask-phone">
        {askFields.phone.label}
      </label>
      <input
        id="ask-phone"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder={askFields.phone.placeholder}
        value={values.phone}
        onChange={(event) => update("phone", event.target.value)}
        aria-invalid={errors.phone ? true : undefined}
        className={fieldBox}
      />
      {errors.phone ? (
        <p role="alert" className="font-body text-[clamp(12px,0.56vw,11px)] text-[#ec1c24]">
          {errors.phone}
        </p>
      ) : null}

      <label className="sr-only" htmlFor="ask-question">
        {askFields.question.label}
      </label>
      <textarea
        id="ask-question"
        name="question"
        rows={3}
        placeholder={askFields.question.placeholder}
        value={values.question}
        onChange={(event) => update("question", event.target.value)}
        aria-invalid={errors.question ? true : undefined}
        className={`${fieldBox} resize-none`}
      />
      {errors.question ? (
        <p role="alert" className="font-body text-[clamp(12px,0.56vw,11px)] text-[#ec1c24]">
          {errors.question}
        </p>
      ) : null}

      {formError ? (
        <p role="alert" className="font-body text-[clamp(12px,0.56vw,11px)] text-[#ec1c24]">
          {formError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={sending}
        className="flex h-[clamp(30px,1.82vw,35px)] w-full items-center justify-center gap-[clamp(6px,0.42vw,8px)] rounded-full bg-gold font-body text-[clamp(15px,0.9375vw,18px)] leading-none font-semibold text-ink transition-colors duration-200 hover:bg-gold-deep disabled:cursor-not-allowed disabled:opacity-70"
      >
        {sending ? (
          <>
            <span
              aria-hidden="true"
              className="size-[1em] animate-spin rounded-full border-2 border-ink/25 border-t-ink"
            />
            Sending…
          </>
        ) : (
          "Send"
        )}
      </button>
    </form>
  );
}
