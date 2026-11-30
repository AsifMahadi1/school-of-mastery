import { NextResponse, type NextRequest } from "next/server";

import { enrollmentSchema } from "@/lib/enrollment";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { validateScreenshot } from "@/lib/screenshot";
import { submitEnrollment, type ScreenshotPayload } from "@/lib/sheets";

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

  try {
    const result = await submitEnrollment(parsed.data, screenshot);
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
