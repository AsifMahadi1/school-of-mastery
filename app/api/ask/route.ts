import { NextResponse, type NextRequest } from "next/server";

import { questionSchema } from "@/lib/question";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { submitQuestion } from "@/lib/sheets";

// Talks to the Apps Script endpoint over fetch, so it runs on the Node.js
// runtime (the default).

/**
 * POST /api/ask — the "Ask Us" question form in the FAQ panel's card.
 *
 * JSON body { name, phone, question }. Validated with the same zod schema the
 * browser uses, then handed to lib/sheets.ts, which appends one row to the
 * `Questions` tab of the teacher's spreadsheet (google-apps-script/Code.gs,
 * action "question").
 *
 * The rate limit shares the enrollment route's sliding window but keeps its own
 * key, so asking a question never eats an enrollment attempt (or the reverse).
 *
 * Every response is JSON { ok, error? }. Raw backend errors are only logged
 * server-side — the client gets a friendly sentence.
 */
export async function POST(request: NextRequest) {
  const limited = rateLimit(`ask:${clientIp(request.headers)}`);
  if (!limited.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: "You've sent a few questions already. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, Math.ceil(limited.retryAfterMs / 1000))) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "We couldn't read the form. Please refresh the page and try again." },
      { status: 400 },
    );
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const parsed = questionSchema.safeParse({
    name: String(raw.name ?? ""),
    phone: String(raw.phone ?? ""),
    question: String(raw.question ?? ""),
  });

  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const field = typeof first?.path[0] === "string" ? first.path[0] : undefined;
    return NextResponse.json(
      { ok: false, error: first?.message ?? "Please check the form and try again.", field },
      { status: 400 },
    );
  }

  try {
    const result = await submitQuestion(parsed.data);
    if (result.ok) {
      return NextResponse.json({ ok: true });
    }
    // A { ok: false } answer that is not a validation problem (rejected secret,
    // script error) is a server-side problem from the visitor's point of view.
    console.error("ask: backend rejected the question", result.error);
    return NextResponse.json(
      { ok: false, error: "We couldn't save your question just now. Please try again in a moment." },
      { status: 502 },
    );
  } catch (error) {
    console.error("ask: could not submit the question", error);
    return NextResponse.json(
      { ok: false, error: "We couldn't save your question just now. Please try again in a moment." },
      { status: 502 },
    );
  }
}
