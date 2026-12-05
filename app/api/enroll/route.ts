import { NextResponse, type NextRequest } from "next/server";

import { enrollmentSchema } from "@/lib/enrollment";
import { isIdCheckVerdict, type IdCheckVerdict } from "@/lib/ocr";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { validateScreenshot } from "@/lib/screenshot";
import { submitEnrollment, type ScreenshotCheck, type ScreenshotPayload } from "@/lib/sheets";

// The route reads the multipart body and talks to the Apps Script endpoint
// over fetch, so it runs on the Node.js runtime (the default).

/**
 * POST /api/enroll — the enrollment form.
 *
 * Accepts multipart/form-data (the screenshot rides along as a File). Validates
 * with the same zod schema the browser uses, turns the screenshot into base64,
 * then hands everything to lib/sheets.ts, which appends one row to the
 * teacher's Google Sheet (and stores the screenshot in Drive).
 *
 * The form also posts its in-browser OCR verdict ("does the typed transaction ID
 * appear on the screenshot?"). That answer is only a hint for the teacher, so it
 * is sanitised here and can never block a submission.
 *
 * Every response is JSON { ok, error? }. Raw backend errors are only ever
 * logged server-side — the client gets a friendly sentence.
 */
export async function POST(request: NextRequest) {
  const limited = rateLimit(clientIp(request.headers));
  if (!limited.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: "You've submitted this a few times already. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, Math.ceil(limited.retryAfterMs / 1000))) },
      },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "We couldn't read the form. Please refresh the page and try again." },
      { status: 400 },
    );
  }

  const parsed = enrollmentSchema.safeParse({
    fullName: String(form.get("fullName") ?? ""),
    profession: String(form.get("profession") ?? ""),
    phone: String(form.get("phone") ?? ""),
    address: String(form.get("address") ?? ""),
    paymentMethod: String(form.get("paymentMethod") ?? ""),
    transactionId: String(form.get("transactionId") ?? ""),
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        error: issue?.message ?? "Please check the form and try again.",
        field: issue?.path?.[0] ?? null,
      },
      { status: 400 },
    );
  }

  // Optional screenshot — validated again here (the browser check is just UX).
  let screenshot: ScreenshotPayload | null = null;
  const file = form.get("screenshot");
  if (file instanceof File && file.size > 0) {
    const check = validateScreenshot(file);
    if (!check.ok) {
      return NextResponse.json({ ok: false, error: check.error, field: "screenshot" }, { status: 400 });
    }
    screenshot = {
      fileName: file.name || "screenshot",
      contentType: file.type || "application/octet-stream",
      base64: Buffer.from(await file.arrayBuffer()).toString("base64"),
    };
  }

  const check = readScreenshotCheck(form, screenshot !== null);

  try {
    const result = await submitEnrollment(parsed.data, screenshot, check);
    if (!result.ok) {
      if (result.duplicate) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "This transaction ID has already been submitted. If that wasn't you, message us on WhatsApp or Discord and we'll sort it out.",
            field: "transactionId",
          },
          { status: 409 },
        );
      }
      console.error("[enroll] backend rejected the submission:", result.error);
      return NextResponse.json(
        { ok: false, error: "Something went wrong on our side. Please try again in a moment." },
        { status: 500 },
      );
    }
  } catch (error) {
    console.error("[enroll] submit failed:", error);
    return NextResponse.json(
      { ok: false, error: "Something went wrong on our side. Please try again in a moment." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}

/**
 * Reads the advisory screenshot check off the form.
 *
 * Both values come from the student's browser, so neither is trusted: the verdict
 * must be one of the known codes, and the detected ID is kept only when it is a
 * plain alphanumeric token — which also keeps something like "=IMPORTRANGE(...)"
 * from reaching the spreadsheet as a live formula. A submission with no
 * screenshot reports "no-screenshot" regardless of what the form claims.
 */
const READ_ID_PATTERN = /^[A-Z0-9]{0,20}$/;

const ID_KEEPING_VERDICTS: readonly IdCheckVerdict[] = ["verified", "match-ocr", "mismatch"];

function readScreenshotCheck(form: FormData, hasScreenshot: boolean): ScreenshotCheck {
  if (!hasScreenshot) {
    return { verdict: "no-screenshot", detectedId: "" };
  }

  const claimed = String(form.get("screenshotCheck") ?? "");
  let verdict: IdCheckVerdict = isIdCheckVerdict(claimed) ? claimed : "not-checked";
  if (verdict === "no-screenshot") verdict = "not-checked"; // a screenshot is attached

  const rawId = String(form.get("screenshotReadId") ?? "").trim().toUpperCase();
  const detectedId = ID_KEEPING_VERDICTS.includes(verdict) && READ_ID_PATTERN.test(rawId) ? rawId : "";

  return { verdict, detectedId };
}
